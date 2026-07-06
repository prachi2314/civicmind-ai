from app.agents.base import AgentResult, BaseAgent, SessionState


class PredictionAgent(BaseAgent):
    name = "prediction_agent"
    system_instruction = (
        "You are the Prediction Agent inside CivicMind AI. Given the Intelligence "
        "Agent's findings and historical outcomes of similar past incidents, forecast "
        "whether this situation will escalate, and how confident you are. Confidence "
        "must reflect genuine evidentiary support (a novel incident with no historical "
        "precedent should score LOW confidence, not high). Output strict JSON with keys: "
        "escalation_likelihood_pct (integer 0-100), forecast_window_hours (integer), "
        "confidence_score (float 0-1), reasoning (string explaining what evidence "
        "drove the score, referencing specific precedents if available)."
    )
    response_json_schema = {
        "type": "object",
        "properties": {
            "escalation_likelihood_pct": {"type": "integer"},
            "forecast_window_hours": {"type": "integer"},
            "confidence_score": {"type": "number"},
            "reasoning": {"type": "string"},
        },
        "required": [
            "escalation_likelihood_pct",
            "forecast_window_hours",
            "confidence_score",
            "reasoning",
        ],
    }

    def run(self, state: SessionState) -> AgentResult:
        intelligence_output = state.outputs.get("intelligence_agent")
        prompt = (
            f"Intelligence Agent findings:\n{intelligence_output.output if intelligence_output else '{}'}\n\n"
            f"Historical precedent (recent similar incidents):\n{state.history[-10:]}\n\n"
            "Produce the JSON forecast described in your instructions."
        )
        raw, latency = self._timed(self._generate, prompt, json_mode=True)
        parsed = self._safe_json(raw)

        result = AgentResult(
            agent_name=self.name,
            output=parsed,
            reasoning=parsed.get("reasoning"),
            confidence=parsed.get("confidence_score"),
            latency_ms=latency,
            raw_response=raw,
        )
        state.record(result)
        return result
