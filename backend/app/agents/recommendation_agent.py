from app.agents.base import AgentResult, BaseAgent, SessionState


class RecommendationAgent(BaseAgent):
    name = "recommendation_agent"
    system_instruction = (
        "You are the Recommendation Agent inside CivicMind AI. Given the Intelligence "
        "Agent's findings and the Prediction Agent's forecast, propose 2-3 ranked "
        "candidate actions a human decision-maker could approve. Every option must "
        "state a concrete trade-off, not a vague platitude. Output strict JSON with key "
        "'options': an array of objects each with: action (string, imperative, e.g. "
        "'Dispatch repair crew to Ward 7 within 1 hour'), department (string), "
        "rationale (string, 1-2 sentences, references specific evidence), "
        "estimated_impact (string), rank (integer, 1 = top choice)."
    )
    response_json_schema = {
        "type": "object",
        "properties": {
            "options": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "action": {"type": "string"},
                        "department": {"type": "string"},
                        "rationale": {"type": "string"},
                        "estimated_impact": {"type": "string"},
                        "rank": {"type": "integer"},
                    },
                    "required": ["action", "department", "rationale", "estimated_impact", "rank"],
                },
            }
        },
        "required": ["options"],
    }

    def run(self, state: SessionState) -> AgentResult:
        intelligence = state.outputs.get("intelligence_agent")
        prediction = state.outputs.get("prediction_agent")
        prompt = (
            f"Intelligence findings:\n{intelligence.output if intelligence else '{}'}\n\n"
            f"Prediction forecast:\n{prediction.output if prediction else '{}'}\n\n"
            "Produce the ranked JSON options described in your instructions."
        )
        raw, latency = self._timed(self._generate, prompt, json_mode=True)
        parsed = self._safe_json(raw)
        top = (parsed.get("options") or [{}])[0]

        result = AgentResult(
            agent_name=self.name,
            output=parsed,
            reasoning=top.get("rationale"),
            confidence=prediction.confidence if prediction else None,
            latency_ms=latency,
            raw_response=raw,
        )
        state.record(result)
        return result
