import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import agents, copilot_reports, decisions
from app.core.config import get_settings

settings = get_settings()

logging.basicConfig(level=settings.log_level)

app = FastAPI(
    title="CivicMind AI API",
    description="The AI Operating System for Smarter Communities",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agents.router)
app.include_router(decisions.router)
app.include_router(copilot_reports.copilot_router)
app.include_router(copilot_reports.reports_router)


@app.get("/health")
def health():
    return {"status": "ok", "environment": settings.environment}
