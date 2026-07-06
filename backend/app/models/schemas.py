from typing import Any, Optional

from pydantic import BaseModel, Field


class IncidentIn(BaseModel):
    source_type: str = Field(..., examples=["citizen_complaint", "sensor", "news", "manual"])
    category: str = Field(..., examples=["water_outage", "pothole", "air_quality"])
    description: str
    location: Optional[dict] = None  # {"lat": ..., "lng": ...}
    ward_id: str
    reported_at: Optional[str] = None
    attachments: list[str] = []


class AgentResultOut(BaseModel):
    agent_name: str
    output: Any
    reasoning: Optional[str] = None
    confidence: Optional[float] = None
    latency_ms: int = 0


class OrchestrationResponse(BaseModel):
    session_id: str
    incident: dict
    is_valid: bool
    agent_results: list[AgentResultOut]


class ApproveRequest(BaseModel):
    session_id: str
    option_rank: int = 1


class CopilotRequest(BaseModel):
    session_id: str
    question: str


class ReportRequest(BaseModel):
    session_id: str
    report_type: str = "daily"  # daily | weekly
