from app.agents.base import AgentResult, BaseAgent, SessionState


class IntelligenceAgent(BaseAgent):
    name = "intelligence_agent"
    system_instruction = (
        "You are the Intelligence Agent inside CivicMind AI, a civic decision-support "
        "system. Given a cleaned civic incident (or batch of related incidents), "
        "identify patterns, cross-source correlations, and anomalies. Be concrete: "
        "reference the specific data points that support your finding. Output strict "
        "JSON with keys: summary (string, 2-3 sentences), anomaly_detected (bool), "
        "correlated_signals (array of strings), severity (one of low/medium/high/critical)."
    )
    response_json_schema = {
        "type": "object",
        "properties": {
            "summary": {"type": "string"},
            "anomaly_detected": {"type": "boolean"},
            "correlated_signals": {"type": "array", "items": {"type": "string"}},
            "severity": {"type": "string", "enum": ["low", "medium", "high", "critical"]},
        },
        "required": ["summary", "anomaly_detected", "correlated_signals", "severity"],
    }

    def run(self, state: SessionState) -> AgentResult:
        prompt = (
            f"Incident data:\n{state.incident}\n\n"
            f"Related recent history for this ward/category:\n{state.history[-5:]}\n\n"
            "Analyze this and produce the JSON described in your instructions."
        )
        raw, latency = self._timed(self._generate, prompt, json_mode=True)
        parsed = self._safe_json(raw)

        result = AgentResult(
            agent_name=self.name,
            output=parsed,
            reasoning=parsed.get("summary"),
            confidence=None,  # confidence is owned by the Prediction Agent, not this one
            latency_ms=latency,
            raw_response=raw,
        )
        state.record(result)
        return result
