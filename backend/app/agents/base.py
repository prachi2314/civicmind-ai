"""
BaseAgent

A thin wrapper around the Gemini API that gives every agent in the system
a consistent interface: a name, a system instruction, a `run()` method,
and structured logging into the shared session state.

In production this maps directly onto a Google ADK `LlmAgent` - the same
system_instruction / tools / run pattern - so swapping this shim for the
real `google.adk.agents.LlmAgent` is a mechanical change, not a redesign.
"""
from __future__ import annotations

import json
import logging
import os
import time
from dataclasses import dataclass, field
from typing import Any

from dotenv import load_dotenv
from google import genai

load_dotenv()

from app.core.config import get_settings

logger = logging.getLogger("civicmind.agents")
settings = get_settings()


@dataclass
class AgentResult:
    agent_name: str
    output: Any
    reasoning: str | None = None
    confidence: float | None = None
    latency_ms: int = 0
    raw_response: str | None = None


@dataclass
class SessionState:
    """Shared state object passed between agents by the Orchestrator.
    Mirrors ADK's session/state pattern - each agent reads what it needs
    and writes its output back under its own key.
    """
    session_id: str
    incident: dict[str, Any]
    history: list[dict[str, Any]] = field(default_factory=list)
    outputs: dict[str, AgentResult] = field(default_factory=dict)

    def record(self, result: AgentResult) -> None:
        self.outputs[result.agent_name] = result
        self.history.append(
            {
                "agent": result.agent_name,
                "confidence": result.confidence,
                "reasoning": result.reasoning,
            }
        )


class BaseAgent:
    """Common Gemini-backed agent behavior."""

    name: str = "base_agent"
    system_instruction: str = "You are a helpful assistant."
    model: str = settings.gemini_model
    response_json_schema: dict | None = None  # set by subclasses for structured output

    def __init__(self) -> None:
        self._client = genai.Client()  # picks up GOOGLE_API_KEY / ADC automatically

    def _generate(self, prompt: str, *, json_mode: bool = False) -> str:
        config: dict[str, Any] = {"system_instruction": self.system_instruction}
        if json_mode:
            config["response_mime_type"] = "application/json"
            if self.response_json_schema:
                config["response_schema"] = self.response_json_schema

        response = self._client.models.generate_content(
            model=self.model,
            contents=prompt,
            config=config,
        )
        return response.text

    def run(self, state: SessionState) -> AgentResult:  # pragma: no cover - overridden
        raise NotImplementedError

    def _timed(self, fn, *args, **kwargs) -> tuple[Any, int]:
        start = time.perf_counter()
        result = fn(*args, **kwargs)
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        return result, elapsed_ms

    @staticmethod
    def _safe_json(raw: str) -> dict:
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            logger.warning("Agent returned non-JSON output, wrapping as text: %s", raw[:200])
            return {"text": raw}
