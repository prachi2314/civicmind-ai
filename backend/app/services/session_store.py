"""
In-memory SessionState store keyed by session_id.

For the hackathon demo this is intentionally simple - a single Cloud Run
instance holds state in memory, which is fine for a live demo. The
`sessions/{sessionId}` Firestore collection defined in the Phase 1 blueprint
is the production replacement: same interface (get/set by session_id),
different backend. Swapping this out is a one-file change.
"""
from app.agents.base import SessionState

_STORE: dict[str, SessionState] = {}


def save(state: SessionState) -> None:
    _STORE[state.session_id] = state


def get(session_id: str) -> SessionState | None:
    return _STORE.get(session_id)
