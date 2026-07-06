from fastapi import APIRouter, HTTPException

from app.agents.orchestrator import OrchestratorAgent
from app.models.schemas import ApproveRequest
from app.services import session_store

router = APIRouter(prefix="/api/v1/decisions", tags=["decisions"])
orchestrator = OrchestratorAgent()


@router.post("/approve")
def approve(request: ApproveRequest):
    """Human approves a specific ranked recommendation option. Triggers the
    Workflow Agent to create and assign the real task."""
    state = session_store.get(request.session_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Session not found")

    try:
        state = orchestrator.approve_recommendation(state, option_rank=request.option_rank)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    session_store.save(state)
    task = state.outputs["workflow_agent"].output
    return {"session_id": state.session_id, "task": task}
