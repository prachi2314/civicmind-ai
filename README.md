# CivicMind AI
### The AI Operating System for Smarter Communities

Built for the **Google Gen AI Academy APAC Hackathon**.

CivicMind AI turns fragmented civic signals — citizen complaints, sensor
data, utility outages, and more — into explainable, ranked, actionable
decisions using a coordinated pipeline of Gemini-powered AI agents.

**Live demo:** https://civicmind-ai-frontend-761101403490.asia-south1.run.app

---

## What's actually in this repo

| Folder | What it is |
|---|---|
| `backend/` | FastAPI service running the 8-agent AI pipeline (Gemini-powered) |
| `frontend/` | Next.js dashboard — the Executive Dashboard, Decision Timeline, and Decision Copilot |

## How it works, in one sentence

A citizen complaint (or sensor signal) comes in → gets cleaned and validated →
an **Intelligence Agent** finds the pattern → a **Prediction Agent** forecasts
escalation risk with an honest confidence score → a **Recommendation Agent**
proposes ranked actions with trade-offs → a human approves → a **Workflow
Agent** creates and routes the real task.

## Tech stack

- **Backend:** FastAPI, Python, Google Gemini API (`google-genai`)
- **Frontend:** Next.js, Tailwind CSS, Recharts, Lucide icons
- **Deployment:** Google Cloud Run (both services)

## Running it locally

See [`backend/README.md`](backend/README.md) and the Quickstart below for
the frontend. You'll need your own Gemini API key from
[aistudio.google.com/apikey](https://aistudio.google.com/apikey) — never
commit this key to the repo (see `.gitignore`).

### Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env          # then add your GOOGLE_API_KEY
uvicorn app.main:app --reload --port 8080
```
Visit `http://localhost:8080/docs` to test the API directly.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Visit `http://localhost:3000`. Make sure the backend is running first, and
that `API_BASE` in `frontend/app/components/CivicMindDashboard.jsx` points
at your backend's address.

## Deployment

Both services are deployed independently to Cloud Run:
```bash
# Backend
cd backend
gcloud run deploy civicmind-ai-backend --source . --region asia-south1 --allow-unauthenticated --set-env-vars="GOOGLE_API_KEY=your-key-here,CORS_ORIGINS=*"

# Frontend
cd frontend
gcloud run deploy civicmind-ai-frontend --source . --region asia-south1 --allow-unauthenticated
```

## Project status

- ✅ Backend: 8-agent pipeline live, tested against real Gemini calls
- ✅ Frontend: Decision Timeline connected to the real backend end-to-end
- ✅ Deployed live on Google Cloud Run
- ⏳ Score cards / risk heatmap: currently sample data, pending a historical
  incidents database (Firestore/BigQuery)
- ⏳ "What If" Simulator, Emergency Mode: future work

## Team

**Ward Zero**