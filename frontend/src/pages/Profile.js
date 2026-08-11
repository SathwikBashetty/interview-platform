import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import StreakCard from "../components/StreakCard";
import "./Profile.css";

export default function Profile() {
  const { user, sessions, streak } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("profile");

  const codingSessions     = sessions.filter((s) => s.type === "coding");
  const behavioralSessions = sessions.filter((s) => s.type === "behavioral");
  const avgScore = sessions.length
    ? (sessions.reduce((a, b) => a + b.score, 0) / sessions.length).toFixed(1)
    : "—";

  return (
    <div className="profile-page">
      <header className="profile-topbar">
        <div className="topbar-left">
          <button className="back-btn" onClick={() => navigate("/dashboard")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Dashboard
          </button>
          <div className="topbar-brand">
            <span>⚡</span>
            <span>InterviewAI</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-page">Profile</span>
          </div>
        </div>
      </header>

      <div className="profile-body">

        {/* ── Profile Hero ── */}
        <div className="profile-hero">
          <div className="hero-avatar">{user.name.charAt(0)}</div>
          <div className="hero-info">
            <h1 className="hero-name">{user.name}</h1>
            <p className="hero-email">{user.email}</p>
            <span className="hero-plan">{user.plan}</span>
          </div>
          {/* Streak badge inside hero */}
          {streak?.current > 0 && (
            <div className="hero-streak">
              <span className="hero-streak-fire">🔥</span>
              <div className="hero-streak-info">
                <span className="hero-streak-num">{streak.current}</span>
                <span className="hero-streak-label">day streak</span>
              </div>
            </div>
          )}
        </div>

        {/* ── Stats Row ── */}
        <div className="profile-stats">
          {[
            { label: "Total Sessions", value: sessions.length,           icon: "🎯" },
            { label: "Coding",         value: codingSessions.length,     icon: "💻" },
            { label: "Behavioral",     value: behavioralSessions.length, icon: "🎤" },
            { label: "Avg Score",      value: avgScore !== "—" ? `${avgScore}/10` : "—", icon: "⭐" },
          ].map((s) => (
            <div key={s.label} className="pstat-card">
              <span className="pstat-icon">{s.icon}</span>
              <span className="pstat-value">{s.value}</span>
              <span className="pstat-label">{s.label}</span>
            </div>
          ))}
        </div>

        {/* ── Streak & Activity Heatmap ── */}
        <StreakCard />

        {/* ── Tabs ── */}
        <div className="profile-tabs">
          {["profile", "settings"].map((t) => (
            <button
              key={t}
              className={`tab-btn ${activeTab === t ? "active" : ""}`}
              onClick={() => setActiveTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* ── Profile Tab ── */}
        {activeTab === "profile" && (
          <div className="tab-content">
            <div className="form-card">
              <h3 className="form-title">Personal Information</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label>Full Name</label>
                  <input type="text" defaultValue={user.name} />
                </div>
                <div className="form-field">
                  <label>Email Address</label>
                  <input type="email" defaultValue={user.email} disabled />
                </div>
                <div className="form-field">
                  <label>Role / Target Position</label>
                  <input type="text" placeholder="e.g. Software Engineer, Data Scientist" />
                </div>
                <div className="form-field">
                  <label>Experience Level</label>
                  <select>
                    <option>Fresher (0-1 years)</option>
                    <option>Junior (1-3 years)</option>
                    <option>Mid-level (3-5 years)</option>
                    <option>Senior (5+ years)</option>
                  </select>
                </div>
              </div>
              <button className="save-btn">Save Changes</button>
            </div>
          </div>
        )}

        {/* ── Settings Tab ── */}
        {activeTab === "settings" && (
          <div className="tab-content">
            <div className="form-card">
              <h3 className="form-title">Preferences</h3>
              <div className="settings-list">
                {[
                  { label: "Email notifications for session summaries", defaultChecked: true },
                  { label: "Show STAR method guide on behavioral page",  defaultChecked: true },
                  { label: "Auto-save answers before submitting",        defaultChecked: false },
                ].map((s, i) => (
                  <div key={i} className="setting-item">
                    <p className="setting-label">{s.label}</p>
                    <label className="toggle">
                      <input type="checkbox" defaultChecked={s.defaultChecked} />
                      <span className="toggle-track">
                        <span className="toggle-thumb" />
                      </span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-card danger-card">
              <h3 className="form-title danger-title">Danger Zone</h3>
              <div className="danger-actions">
                <div className="danger-item">
                  <div>
                    <p className="danger-label">Clear all session history</p>
                    <p className="danger-sub">
                      This will permanently delete all your past sessions and scores.
                    </p>
                  </div>
                  <button className="danger-btn">Clear History</button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}