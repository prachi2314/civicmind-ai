from fastapi import APIRouter, HTTPException

from app.agents.orchestrator import OrchestratorAgent
from app.models.schemas import AgentResultOut, IncidentIn, OrchestrationResponse
from app.services import session_store

router = APIRouter(prefix="/api/v1/agents", tags=["agents"])
orchestrator = OrchestratorAgent()


@router.post("/orchestrate", response_model=OrchestrationResponse)
def orchestrate(incident: IncidentIn):
    """Runs the full agent pipeline (collect -> clean -> analyze -> predict ->
    recommend) for a single incoming incident and returns every agent's
    output, so the frontend can render the Decision Timeline step by step."""
    state = orchestrator.process_incident(incident.model_dump())
    session_store.save(state)

    cleaning_result = state.outputs.get("cleaning_agent")
    is_valid = bool(cleaning_result and cleaning_result.output.get("is_valid"))

    return OrchestrationResponse(
        session_id=state.session_id,
        incident=state.incident,
        is_valid=is_valid,
        agent_results=[
            AgentResultOut(
                agent_name=r.agent_name,
                output=r.output,
                reasoning=r.reasoning,
                confidence=r.confidence,
                latency_ms=r.latency_ms,
            )
            for r in state.outputs.values()
        ],
    )


@router.get("/sessions/{session_id}", response_model=OrchestrationResponse)
def get_session(session_id: str):
    state = session_store.get(session_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Session not found")

    cleaning_result = state.outputs.get("cleaning_agent")
    is_valid = bool(cleaning_result and cleaning_result.output.get("is_valid"))

    return OrchestrationResponse(
        session_id=state.session_id,
        incident=state.incident,
        is_valid=is_valid,
        agent_results=[
            AgentResultOut(
                agent_name=r.agent_name,
                output=r.output,
                reasoning=r.reasoning,
                confidence=r.confidence,
                latency_ms=r.latency_ms,
            )
            for r in state.outputs.values()
        ],
    )
