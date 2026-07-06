import uuid
from datetime import datetime, timedelta

from app.agents.base import AgentResult, BaseAgent, SessionState

# Department -> default SLA hours, keeps task creation deterministic and fast
DEPARTMENT_SLA_HOURS = {
    "water": 4,
    "sanitation": 12,
    "transport": 24,
    "electricity": 6,
    "public_health": 2,
    "default": 24,
}


class WorkflowAgent(BaseAgent):
    """Non-LLM agent: turns an *approved* recommendation option into a
    concrete task record. Deliberately deterministic - once a human has
    approved an action, execution should be predictable, not generative.
    """

    name = "workflow_agent"

    def run(self, state: SessionState, approved_option: dict) -> AgentResult:
        department = approved_option.get("department", "default").lower()
        sla_hours = DEPARTMENT_SLA_HOURS.get(department, DEPARTMENT_SLA_HOURS["default"])

        task = {
            "task_id": str(uuid.uuid4()),
            "assigned_department": approved_option.get("department"),
            "action": approved_option.get("action"),
            "priority": "high" if sla_hours <= 6 else "medium",
            "sla_deadline": (datetime.utcnow() + timedelta(hours=sla_hours)).isoformat(),
            "status": "assigned",
            "source_incident": state.incident,
        }

        result = AgentResult(
            agent_name=self.name,
            output=task,
            reasoning=f"Task auto-created and routed to {approved_option.get('department')} "
            f"with a {sla_hours}h SLA based on department default.",
            confidence=1.0,
            latency_ms=0,
        )
        state.record(result)
        return result
