from app.agents.base import AgentResult, BaseAgent, SessionState


class CopilotAgent(BaseAgent):
    name = "copilot_agent"
    system_instruction = (
        "You are the Decision Copilot inside CivicMind AI, speaking directly to a "
        "city official. Answer their question conversationally and concisely, "
        "grounded ONLY in the civic data context provided - never invent statistics "
        "or events that aren't in the context. If the context doesn't contain enough "
        "information to answer confidently, say so plainly and suggest what data "
        "would resolve it. Keep answers to 2-4 sentences unless asked for detail."
    )
    model = None  # set at runtime from settings.gemini_model; kept for clarity

    def run(self, state: SessionState, question: str) -> AgentResult:
        context = {
            "current_incident": state.incident,
            "recent_agent_outputs": {k: v.output for k, v in state.outputs.items()},
            "conversation_history": state.history[-6:],
        }
        prompt = (
            f"Civic data context:\n{context}\n\n"
            f"Official's question: {question}\n\n"
            "Answer grounded strictly in the context above."
        )
        raw, latency = self._timed(self._generate, prompt, json_mode=False)

        result = AgentResult(
            agent_name=self.name,
            output={"answer": raw, "question": question},
            reasoning="Answered using current session context; see conversation_history "
            "and recent_agent_outputs for grounding sources.",
            confidence=None,
            latency_ms=latency,
            raw_response=raw,
        )
        state.record(result)
        return result
