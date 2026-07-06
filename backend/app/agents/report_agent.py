from app.agents.base import AgentResult, BaseAgent, SessionState


class ReportAgent(BaseAgent):
    name = "report_agent"
    system_instruction = (
        "You are the Report Agent inside CivicMind AI. Write a natural-language "
        "executive briefing or weekly report for a busy city administrator. Lead "
        "with what matters most today - do not summarize everything equally. Use "
        "plain, direct language a non-technical official can act on immediately. "
        "Output strict JSON with keys: headline (string, one sentence), "
        "priority_items (array of strings, each a single actionable insight), "
        "full_narrative (string, 3-5 sentences)."
    )
    response_json_schema = {
        "type": "object",
        "properties": {
            "headline": {"type": "string"},
            "priority_items": {"type": "array", "items": {"type": "string"}},
            "full_narrative": {"type": "string"},
        },
        "required": ["headline", "priority_items", "full_narrative"],
    }

    def run(self, state: SessionState, report_type: str = "daily") -> AgentResult:
        prompt = (
            f"Report type: {report_type}\n"
            f"Recent decisions and agent outputs:\n{state.history}\n\n"
            "Write the JSON briefing described in your instructions."
        )
        raw, latency = self._timed(self._generate, prompt, json_mode=True)
        parsed = self._safe_json(raw)

        result = AgentResult(
            agent_name=self.name,
            output=parsed,
            reasoning=parsed.get("headline"),
            confidence=None,
            latency_ms=latency,
            raw_response=raw,
        )
        state.record(result)
        return result
