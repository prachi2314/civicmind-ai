"""
OrchestratorAgent

The root ADK agent. Owns sequencing, error handling, and the shared
SessionState object that flows between every sub-agent. This is the
piece a judge should see running live during the demo: raw incident in,
explainable ranked recommendation out, in one traceable pipeline.
"""
from __future__ import annotations

import logging
import uuid

from app.agents.base import SessionState
from app.agents.cleaning_agent import CleaningAgent
from app.agents.copilot_agent import CopilotAgent
from app.agents.data_collection_agent import DataCollectionAgent
from app.agents.intelligence_agent import IntelligenceAgent
from app.agents.prediction_agent import PredictionAgent
from app.agents.recommendation_agent import RecommendationAgent
from app.agents.report_agent import ReportAgent
from app.agents.workflow_agent import WorkflowAgent

logger = logging.getLogger("civicmind.orchestrator")


class OrchestratorAgent:
    def __init__(self) -> None:
        self.data_collection = DataCollectionAgent()
        self.cleaning = CleaningAgent()
        self.intelligence = IntelligenceAgent()
        self.prediction = PredictionAgent()
        self.recommendation = RecommendationAgent()
        self.workflow = WorkflowAgent()
        self.report = ReportAgent()
        self.copilot = CopilotAgent()

    def process_incident(self, raw_incident: dict, history: list[dict] | None = None) -> SessionState:
        """Runs the full pipeline for a single incoming incident:
        collect -> clean -> analyze -> predict -> recommend.
        Stops early and surfaces a clear error if the incident fails
        validation, rather than letting bad data reach Gemini.
        """
        state = SessionState(
            session_id=str(uuid.uuid4()),
            incident=raw_incident,
            history=history or [],
        )

        self.data_collection.run(state)
        cleaning_result = self.cleaning.run(state)

        if not cleaning_result.output.get("is_valid"):
            logger.warning("Incident failed validation, stopping pipeline early: %s",
                            cleaning_result.output.get("missing_fields"))
            return state

        self.intelligence.run(state)
        self.prediction.run(state)
        self.recommendation.run(state)

        return state

    def approve_recommendation(self, state: SessionState, option_rank: int = 1) -> SessionState:
        """Called when a human approves a specific ranked option. Triggers
        the Workflow Agent to create the actual task."""
        recommendation_output = state.outputs.get("recommendation_agent")
        options = (recommendation_output.output.get("options") if recommendation_output else []) or []
        chosen = next((o for o in options if o.get("rank") == option_rank), options[0] if options else None)

        if chosen is None:
            raise ValueError("No recommendation options available to approve.")

        self.workflow.run(state, approved_option=chosen)
        return state

    def generate_briefing(self, state: SessionState, report_type: str = "daily") -> SessionState:
        self.report.run(state, report_type=report_type)
        return state

    def ask_copilot(self, state: SessionState, question: str) -> SessionState:
        self.copilot.run(state, question=question)
        return state
