"use client";
import React, { useState, useMemo } from "react";
import {
  AreaChart, Area, ResponsiveContainer,
} from "recharts";
import {
  Bell, Search, Moon, Sparkles, X, Send, ShieldAlert,
  Droplets, Activity, Leaf, MapPin, CheckCircle2, Clock, ArrowUpRight,
  Plus, Loader2, AlertCircle,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Backend connection
// ---------------------------------------------------------------------------
const API_BASE = " https://civicmind-ai-backend-761101403490.asia-south1.run.app";
// Score cards still use sample trend data — these need a historical
// incidents database behind them, which is separate future work.
const WARDS = [
  { id: "W1", name: "Ward 1 — Riverside", risk: 22 },
  { id: "W2", name: "Ward 2 — Old Town", risk: 41 },
  { id: "W3", name: "Ward 3 — Tech Park", risk: 15 },
  { id: "W4", name: "Ward 4 — Northgate", risk: 58 },
  { id: "W5", name: "Ward 5 — Lakeview", risk: 33 },
  { id: "W6", name: "Ward 6 — Market", risk: 47 },
  { id: "W7", name: "Ward 7 — Greenfield", risk: 78 },
  { id: "W8", name: "Ward 8 — Harborline", risk: 29 },
  { id: "W9", name: "Ward 9 — Millbrook", risk: 12 },
  { id: "W10", name: "Ward 10 — Eastside", risk: 51 },
  { id: "W11", name: "Ward 11 — Southgate", risk: 24 },
  { id: "W12", name: "Ward 12 — Hilltop", risk: 19 },
];
const HEALTH_TREND = [{ d: "Mon", v: 74 }, { d: "Tue", v: 76 }, { d: "Wed", v: 71 }, { d: "Thu", v: 79 }, { d: "Fri", v: 81 }, { d: "Sat", v: 80 }, { d: "Sun", v: 83 }];
const RISK_TREND = [{ d: "Mon", v: 38 }, { d: "Tue", v: 35 }, { d: "Wed", v: 44 }, { d: "Thu", v: 41 }, { d: "Fri", v: 37 }, { d: "Sat", v: 33 }, { d: "Sun", v: 31 }];
const SUSTAIN_TREND = [{ d: "Mon", v: 62 }, { d: "Tue", v: 63 }, { d: "Wed", v: 64 }, { d: "Thu", v: 63 }, { d: "Fri", v: 66 }, { d: "Sat", v: 68 }, { d: "Sun", v: 69 }];

const severityColor = {
  critical: { bg: "rgba(239,68,68,0.15)", text: "#EF4444", ring: "rgba(239,68,68,0.35)" },
  high: { bg: "rgba(239,68,68,0.12)", text: "#F87171", ring: "rgba(239,68,68,0.3)" },
  medium: { bg: "rgba(245,158,11,0.15)", text: "#F59E0B", ring: "rgba(245,158,11,0.35)" },
  low: { bg: "rgba(16,185,129,0.15)", text: "#10B981", ring: "rgba(16,185,129,0.35)" },
};
function riskColor(v) { if (v >= 65) return "#EF4444"; if (v >= 40) return "#F59E0B"; return "#10B981"; }

// ---------------------------------------------------------------------------
// Turns a raw /orchestrate API response into a Decision Timeline item
// ---------------------------------------------------------------------------
function toTimelineItem(apiResponse) {
  const byName = {};
  apiResponse.agent_results.forEach((r) => { byName[r.agent_name] = r; });

  const intelligence = byName.intelligence_agent?.output || {};
  const prediction = byName.prediction_agent?.output || {};
  const recommendation = byName.recommendation_agent?.output || { options: [] };

  return {
    id: apiResponse.session_id,
    sessionId: apiResponse.session_id,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    ward: apiResponse.incident.ward_id || "Unknown ward",
    severity: intelligence.severity || "medium",
    title: intelligence.summary || apiResponse.incident.description,
    confidence: prediction.confidence_score ?? 0.5,
    escalationPct: prediction.escalation_likelihood_pct,
    reasoning: prediction.reasoning || intelligence.summary || "No detailed reasoning returned.",
    options: recommendation.options || [],
    status: "pending",
    isValid: apiResponse.is_valid,
  };
}

// ---------------------------------------------------------------------------

function ScoreCard({ icon: Icon, label, value, suffix = "", trend, accent, data }) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 backdrop-blur-xl"
      style={{ background: "linear-gradient(160deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))", border: "1px solid rgba(255,255,255,0.08)" }}>
      <div className="flex items-center gap-2 mb-1">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${accent}22`, color: accent }}>
          <Icon size={15} />
        </div>
        <span className="text-[13px] font-medium tracking-wide" style={{ color: "#94A3B8" }}>{label}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[32px] font-semibold tabular-nums" style={{ color: "#F8FAFC" }}>{value}{suffix}</span>
        <span className="flex items-center gap-0.5 text-[12px] font-medium" style={{ color: trend >= 0 ? "#10B981" : "#EF4444" }}>
          <ArrowUpRight size={12} style={{ transform: trend < 0 ? "rotate(90deg)" : "none" }} />{Math.abs(trend)}%
        </span>
      </div>
      <div className="h-10 mt-3 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`grad-${label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
                <stop offset="100%" stopColor={accent} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="v" stroke={accent} strokeWidth={1.75} fill={`url(#grad-${label})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TimelineItem({ item, onOpen }) {
  const c = severityColor[item.severity] || severityColor.medium;
  return (
    <button onClick={() => onOpen(item)}
      className="flex-shrink-0 w-[280px] text-left rounded-xl p-4 transition-transform hover:-translate-y-0.5"
      style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${item.status === "pending" ? c.ring : "rgba(255,255,255,0.08)"}` }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: c.bg, color: c.text }}>
          {item.severity}
        </span>
        <span className="text-[11px] flex items-center gap-1" style={{ color: "#64748B" }}><Clock size={11} /> {item.time}</span>
      </div>
      <p className="text-[13px] leading-snug mb-2" style={{ color: "#E2E8F0" }}>{item.title}</p>
      <div className="flex items-center justify-between">
        <span className="text-[11px]" style={{ color: "#64748B" }}>{item.ward}</span>
        <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: "#06B6D4" }}>
          <Sparkles size={11} /> {(item.confidence * 100).toFixed(0)}%
        </span>
      </div>
    </button>
  );
}

function ReasoningDrawer({ item, onClose, onApprove, approving }) {
  if (!item) return null;
  const c = severityColor[item.severity] || severityColor.medium;
  return (
    <div className="fixed inset-0 z-40 flex justify-end" style={{ background: "rgba(2,6,23,0.6)" }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-md p-6 overflow-y-auto"
        style={{ background: "#0B1120", borderLeft: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center justify-between mb-5">
          <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: c.bg, color: c.text }}>
            {item.severity} · {item.ward}
          </span>
          <button onClick={onClose} style={{ color: "#64748B" }}><X size={18} /></button>
        </div>

        <h3 className="text-[18px] font-semibold mb-4" style={{ color: "#F8FAFC" }}>{item.title}</h3>

        <div className="rounded-xl p-4 mb-4" style={{ background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.25)" }}>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} style={{ color: "#06B6D4" }} />
            <span className="text-[12px] font-semibold" style={{ color: "#06B6D4" }}>
              Explainable AI · {(item.confidence * 100).toFixed(0)}% confidence
              {item.escalationPct != null && ` · ${item.escalationPct}% escalation risk`}
            </span>
          </div>
          <p className="text-[13px] leading-relaxed" style={{ color: "#CBD5E1" }}>{item.reasoning}</p>
        </div>

        {item.options?.length > 0 && (
          <div className="space-y-2 mb-6">
            <p className="text-[12px] font-semibold uppercase tracking-wide mb-2" style={{ color: "#94A3B8" }}>Recommended actions</p>
            {item.options.map((opt) => (
              <div key={opt.rank} className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-medium" style={{ color: "#E2E8F0" }}>{opt.action}</p>
                  {opt.rank === 1 && (
                    <span className="flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: "rgba(124,58,237,0.2)", color: "#A78BFA" }}>TOP CHOICE</span>
                  )}
                </div>
                <p className="text-[11px] mt-1" style={{ color: "#64748B" }}>{opt.department} · {opt.estimated_impact}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={() => onApprove(item)} disabled={approving || item.status !== "pending"}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)", color: "#fff" }}>
            {approving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
            {item.status === "pending" ? "Approve top recommendation" : "Already approved"}
          </button>
          <button onClick={onClose} className="rounded-lg px-4 py-2.5 text-[13px] font-medium" style={{ background: "rgba(255,255,255,0.06)", color: "#CBD5E1" }}>Dismiss</button>
        </div>
      </div>
    </div>
  );
}

function NewIncidentModal({ onClose, onSubmitted }) {
  const [form, setForm] = useState({
    category: "water_outage",
    description: "No water supply in our street for the past 18 hours, multiple neighbors have complained",
    ward_id: "W7",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/agents/orchestrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_type: "citizen_complaint",
          category: form.category,
          description: form.description,
          location: {},
          ward_id: form.ward_id,
          reported_at: new Date().toISOString(),
          attachments: [],
        }),
      });
      if (!res.ok) throw new Error(`Backend returned ${res.status}`);
      const data = await res.json();
      onSubmitted(toTimelineItem(data));
    } catch (e) {
      setError(
        e.message.includes("fetch")
          ? "Can't reach the backend. Is uvicorn still running at http://127.0.0.1:8080 ?"
          : e.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(2,6,23,0.7)" }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6" style={{ background: "#0B1120", border: "1px solid rgba(255,255,255,0.1)" }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15px] font-semibold" style={{ color: "#F8FAFC" }}>Report a new incident</h3>
          <button onClick={onClose} style={{ color: "#64748B" }}><X size={18} /></button>
        </div>

        <label className="text-[11px] font-medium" style={{ color: "#94A3B8" }}>Category</label>
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="w-full mb-3 mt-1 rounded-lg px-3 py-2 text-[13px] outline-none"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#E2E8F0" }}>
          <option value="water_outage">Water outage</option>
          <option value="pothole">Pothole</option>
          <option value="air_quality">Air quality</option>
          <option value="waste_management">Waste management</option>
          <option value="power_outage">Power outage</option>
        </select>

        <label className="text-[11px] font-medium" style={{ color: "#94A3B8" }}>Ward ID</label>
        <input value={form.ward_id} onChange={(e) => setForm({ ...form, ward_id: e.target.value })}
          className="w-full mb-3 mt-1 rounded-lg px-3 py-2 text-[13px] outline-none"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#E2E8F0" }} />

        <label className="text-[11px] font-medium" style={{ color: "#94A3B8" }}>Description</label>
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3}
          className="w-full mb-3 mt-1 rounded-lg px-3 py-2 text-[13px] outline-none resize-none"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#E2E8F0" }} />

        {error && (
          <div className="flex items-start gap-2 mb-3 text-[12px] rounded-lg p-2.5" style={{ background: "rgba(239,68,68,0.1)", color: "#F87171" }}>
            <AlertCircle size={14} className="mt-0.5 flex-shrink-0" /> {error}
          </div>
        )}

        <button onClick={submit} disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-semibold disabled:opacity-60"
          style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)", color: "#fff" }}>
          {loading ? <><Loader2 size={15} className="animate-spin" /> Running AI agents… (10–30s)</> : "Submit to AI pipeline"}
        </button>
      </div>
    </div>
  );
}

function CopilotPanel({ open, onClose, sessionId }) {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "I'm the Decision Copilot. Submit an incident first, then ask me about it — I'll ground every answer in the real agent output for that session." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async () => {
    if (!input.trim()) return;
    const q = input.trim();
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");

    if (!sessionId) {
      setMessages((m) => [...m, { role: "assistant", text: "No incident submitted yet — click \"New Incident\" first so I have something real to reason about." }]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/agents/copilot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, question: q }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", text: data.answer || "No answer returned." }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Couldn't reach the backend for that question." }]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50 w-[360px] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
      style={{ height: 460, background: "#0B1120", border: "1px solid rgba(255,255,255,0.1)" }}>
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg,#4F46E5,#06B6D4)" }}>
            <Sparkles size={12} color="#fff" />
          </div>
          <span className="text-[13px] font-semibold" style={{ color: "#F8FAFC" }}>Decision Copilot</span>
        </div>
        <button onClick={onClose} style={{ color: "#64748B" }}><X size={16} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`text-[13px] leading-relaxed max-w-[85%] rounded-xl px-3 py-2 ${m.role === "user" ? "ml-auto" : ""}`}
            style={{ background: m.role === "user" ? "linear-gradient(135deg,#4F46E5,#7C3AED)" : "rgba(255,255,255,0.05)", color: m.role === "user" ? "#fff" : "#E2E8F0" }}>
            {m.text}
          </div>
        ))}
        {loading && <Loader2 size={16} className="animate-spin" style={{ color: "#64748B" }} />}
      </div>
      <div className="p-3 flex items-center gap-2" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask about the current incident…" className="flex-1 bg-transparent text-[13px] outline-none" style={{ color: "#E2E8F0" }} />
        <button onClick={send} style={{ color: "#06B6D4" }}><Send size={16} /></button>
      </div>
    </div>
  );
}

export default function CivicMindDashboard() {
  const [activeItem, setActiveItem] = useState(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [toast, setToast] = useState(null);
  const [approving, setApproving] = useState(false);

  const avgRisk = useMemo(() => Math.round(WARDS.reduce((s, w) => s + w.risk, 0) / WARDS.length), []);
  const latestSessionId = timeline[0]?.sessionId || null;

  const handleIncidentSubmitted = (item) => {
    setTimeline((t) => [item, ...t]);
    setModalOpen(false);
    setActiveItem(item);
  };

  const handleApprove = async (item) => {
    setApproving(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/decisions/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: item.sessionId, option_rank: 1 }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTimeline((t) => t.map((x) => (x.id === item.id ? { ...x, status: "resolved" } : x)));
      setActiveItem(null);
      setToast(`Task created → ${data.task.assigned_department} · SLA ${new Date(data.task.sla_deadline).toLocaleString()}`);
    } catch {
      setToast("Approval failed — check the backend terminal for errors.");
    } finally {
      setApproving(false);
      setTimeout(() => setToast(null), 4000);
    }
  };

  return (
    <div className="min-h-screen w-full"
      style={{
        background: "radial-gradient(1200px 600px at 15% -10%, rgba(79,70,229,0.18), transparent), radial-gradient(1000px 500px at 90% 10%, rgba(6,182,212,0.12), transparent), #05070D",
        fontFamily: "Inter, -apple-system, sans-serif",
      }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { height: 6px; width: 6px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 4px; }
      `}</style>

      <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
            <Activity size={16} color="#fff" />
          </div>
          <div>
            <p className="text-[14px] font-semibold" style={{ color: "#F8FAFC" }}>CivicMind AI</p>
            <p className="text-[11px]" style={{ color: "#64748B" }}>Executive Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-lg px-3 py-1.5 flex-1 max-w-md mx-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <Search size={14} style={{ color: "#64748B" }} />
          <input placeholder="Search incidents, wards, decisions…" className="bg-transparent text-[13px] outline-none flex-1 ml-2" style={{ color: "#CBD5E1" }} />
        </div>
        <div className="flex items-center gap-3">
          <button className="relative" style={{ color: "#94A3B8" }}><Bell size={17} /></button>
          <Moon size={16} style={{ color: "#94A3B8" }} />
          <div className="h-8 w-8 rounded-full flex items-center justify-center text-[12px] font-semibold" style={{ background: "#1E293B", color: "#CBD5E1" }}>MK</div>
        </div>
      </div>

      <div className="px-6 py-6 max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <ScoreCard icon={Droplets} label="Community Health Score" value={83} accent="#10B981" trend={4.2} data={HEALTH_TREND} />
          <ScoreCard icon={ShieldAlert} label="Community Risk Score" value={avgRisk} accent="#F59E0B" trend={-6.1} data={RISK_TREND} />
          <ScoreCard icon={Leaf} label="Sustainability Index" value={69} accent="#06B6D4" trend={3.5} data={SUSTAIN_TREND} />
        </div>

        <div className="rounded-2xl p-5 mb-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[14px] font-semibold" style={{ color: "#F8FAFC" }}>Interactive Risk Heatmap</p>
              <p className="text-[11px]" style={{ color: "#64748B" }}>By ward · sample data</p>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
            {WARDS.map((w) => (
              <div key={w.id} className="rounded-lg p-3 flex flex-col justify-between h-[74px]"
                style={{ background: `${riskColor(w.risk)}18`, border: `1px solid ${riskColor(w.risk)}40` }} title={w.name}>
                <MapPin size={12} style={{ color: riskColor(w.risk) }} />
                <div>
                  <p className="text-[16px] font-semibold tabular-nums" style={{ color: "#F1F5F9" }}>{w.risk}</p>
                  <p className="text-[10px] truncate" style={{ color: "#64748B" }}>{w.id}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl p-5 mb-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[14px] font-semibold" style={{ color: "#F8FAFC" }}>Decision Timeline</p>
              <p className="text-[11px]" style={{ color: "#64748B" }}>Live — powered by your FastAPI backend</p>
            </div>
            <button onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold"
              style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)", color: "#fff" }}>
              <Plus size={14} /> New Incident
            </button>
          </div>
          {timeline.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-[13px]" style={{ color: "#64748B" }}>No incidents yet. Click "New Incident" to run the real AI pipeline.</p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {timeline.map((item) => <TimelineItem key={item.id} item={item} onOpen={setActiveItem} />)}
            </div>
          )}
        </div>
      </div>

      {!copilotOpen && (
        <button onClick={() => setCopilotOpen(true)}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full flex items-center justify-center shadow-2xl transition-transform hover:scale-105"
          style={{ background: "linear-gradient(135deg,#4F46E5,#7C3AED)" }}>
          <Sparkles size={20} color="#fff" />
        </button>
      )}
      <CopilotPanel open={copilotOpen} onClose={() => setCopilotOpen(false)} sessionId={latestSessionId} />
      <ReasoningDrawer item={activeItem} onClose={() => setActiveItem(null)} onApprove={handleApprove} approving={approving} />
      {modalOpen && <NewIncidentModal onClose={() => setModalOpen(false)} onSubmitted={handleIncidentSubmitted} />}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-medium shadow-xl max-w-md text-center"
          style={{ background: "#0F172A", border: "1px solid rgba(16,185,129,0.4)", color: "#F8FAFC" }}>
          <CheckCircle2 size={15} style={{ color: "#10B981" }} /> {toast}
        </div>
      )}
    </div>
  );
}