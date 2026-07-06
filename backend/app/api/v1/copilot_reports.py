from fastapi import APIRouter, HTTPException

from app.agents.orchestrator import OrchestratorAgent
from app.models.schemas import CopilotRequest, ReportRequest
from app.services import session_store

copilot_router = APIRouter(prefix="/api/v1/agents", tags=["copilot"])
reports_router = APIRouter(prefix="/api/v1/reports", tags=["reports"])
orchestrator = OrchestratorAgent()


@copilot_router.post("/copilot")
def copilot(request: CopilotRequest):
    state = session_store.get(request.session_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Session not found")

    state = orchestrator.ask_copilot(state, question=request.question)
    session_store.save(state)
    return state.outputs["copilot_agent"].output


@reports_router.post("/generate")
def generate_report(request: ReportRequest):
    state = session_store.get(request.session_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Session not found")

    state = orchestrator.generate_briefing(state, report_type=request.report_type)
    session_store.save(state)
    return state.outputs["report_agent"].output
