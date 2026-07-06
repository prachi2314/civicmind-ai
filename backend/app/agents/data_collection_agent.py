from app.agents.base import AgentResult, BaseAgent, SessionState


class DataCollectionAgent(BaseAgent):
    """Non-LLM agent: pulls/normalizes raw payloads from ingestion sources
    (webhooks, uploads, sensor feeds) into the shared incident schema before
    any Gemini call happens. Kept deterministic and cheap on purpose - no
    need to spend a model call on structural normalization.
    """

    name = "data_collection_agent"

    def run(self, state: SessionState) -> AgentResult:
        raw = state.incident
        normalized = {
            "source_type": raw.get("source_type", "unknown"),
            "category": raw.get("category", "uncategorized"),
            "description": raw.get("description", ""),
            "location": raw.get("location"),
            "ward_id": raw.get("ward_id"),
            "reported_at": raw.get("reported_at"),
            "attachments": raw.get("attachments", []),
        }
        state.incident = normalized

        result = AgentResult(
            agent_name=self.name,
            output=normalized,
            reasoning="Normalized raw ingestion payload into the shared incident schema.",
            confidence=1.0,
            latency_ms=0,
        )
        state.record(result)
        return result
