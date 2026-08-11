import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import "./History.css";

export default function History() {
  const { sessions } = useApp();
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();

  const filtered = filter === "all" ? sessions : sessions.filter((s) => s.type === filter);

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="history-page">
      <header className="history-topbar">
        <div className="topbar-left">
          <button className="back-btn" onClick={() => navigate("/dashboard")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Dashboard
          </button>
          <div className="topbar-brand">
            <span>⚡</span><span>InterviewAI</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-page">Session History</span>
          </div>
        </div>
      </header>

      <div className="history-body">
        <div className="history-header">
          <div>
            <h1 className="history-title">Your Sessions</h1>
            <p className="history-sub">{sessions.length} session{sessions.length !== 1 ? "s" : ""} recorded</p>
          </div>
          <div className="history-filters">
            {["all", "coding", "behavioral", "interview"].map((f) => (
              <button key={f} className={`h-filter ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No sessions yet</h3>
            <p>Complete a coding or behavioral interview to see your history here.</p>
            <div className="empty-actions">
              <button onClick={() => navigate("/coding")}>Try Coding Interview</button>
              <button onClick={() => navigate("/behavioral")}>Try Behavioral Interview</button>
            </div>
          </div>
        ) : (
          <div className="sessions-list">
            {filtered.map((s) => (
              <div key={s.id} className={`session-card ${s.type}`}>
                <div className="session-left">
                  <div className={`session-type-badge ${s.type}`}>
                    {s.type === "coding" ? "💻" : s.type === "interview" ? "🎯" : "🎤"}{" "}
                    {s.type.charAt(0).toUpperCase() + s.type.slice(1)}
                  </div>
                  <div className="session-info">
                    <h4 className="session-question">{s.question}</h4>
                    {s.category && <span className="session-meta">{s.category}</span>}
                    <span className="session-date">{formatDate(s.date)}</span>
                  </div>
                </div>
                <div className={`session-score ${s.score >= 8 ? "high" : s.score >= 5 ? "mid" : "low"}`}>
                  {s.score}<span>/10</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}