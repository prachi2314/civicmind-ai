from app.agents.base import AgentResult, BaseAgent, SessionState

REQUIRED_FIELDS = ["category", "description", "ward_id"]


class CleaningAgent(BaseAgent):
    """Non-LLM agent: validates completeness and flags low-quality records
    before they reach the reasoning agents. Deterministic by design so
    garbage data never silently reaches Gemini and gets rationalized.
    """

    name = "cleaning_agent"

    def run(self, state: SessionState) -> AgentResult:
        incident = state.incident
        missing = [f for f in REQUIRED_FIELDS if not incident.get(f)]
        is_valid = len(missing) == 0

        incident["quality_flag"] = "valid" if is_valid else "incomplete"
        incident["missing_fields"] = missing
        state.incident = incident

        result = AgentResult(
            agent_name=self.name,
            output={"is_valid": is_valid, "missing_fields": missing},
            reasoning=(
                "All required fields present."
                if is_valid
                else f"Missing required fields: {', '.join(missing)}"
            ),
            confidence=1.0,
            latency_ms=0,
        )
        state.record(result)
        return result
