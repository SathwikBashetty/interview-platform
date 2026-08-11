import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import DailyChallenge from "../components/DailyChallenge";
import "./Dashboard.css";

const NAV_ITEMS = [
  {
    id: "overview", label: "Overview", route: "/dashboard",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
  },
  {
    id: "company", label: "Company Interview", route: "/company-interview",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v8Z"/><path d="M18 9h2a2 2 0 0 1 2 2v11Z"/></svg>
  },
  {
    id: "dsa", label: "DSA Mode", route: "/dsa-interview",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
  },
  {
    id: "coding", label: "Coding Interview", route: "/coding",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
  },
  {
    id: "behavioral", label: "Behavioral", route: "/behavioral",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
  },
  {
    id: "interview", label: "Interview Mode", route: "/interview",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
  },
  {
    id: "history", label: "History", route: "/history",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  },
  {
    id: "profile", label: "Profile", route: "/profile",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
  },
];

const QUICK_ACTIONS = [
  {
    title: "Company-Specific RAG Interview",
    desc: "Targeted mock interviews for Google, Amazon, Meta, TCS, Infosys & 10+ top tech firms",
    tag: "ChromaDB RAG",
    color: "card-purple",
    route: "/company-interview",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v8Z"/><path d="M18 9h2a2 2 0 0 1 2 2v11Z"/></svg>
  },
  {
    title: "DSA Master Interview",
    desc: "Topic-wise Data Structures & Algorithms mock rounds with algorithmic evaluation",
    tag: "14 Topics",
    color: "card-blue",
    route: "/dsa-interview",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 17 22 12"/></svg>
  },
  {
    title: "Coding Interview",
    desc: "Solve real-world problems with AI-powered code evaluation",
    tag: "Gemini Powered",
    color: "card-blue",
    route: "/coding",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
  },
  {
    title: "Behavioral Interview",
    desc: "Answer HR & situational questions with text or voice input",
    tag: "Voice + Text",
    color: "card-green",
    route: "/behavioral",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
  },
];

function Dashboard() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, sessions, streak, logoutUser } = useApp();

  const codingSessions     = sessions.filter((s) => s.type === "coding");
  const behavioralSessions = sessions.filter((s) => s.type === "behavioral");
  const avgScore = sessions.length
    ? (sessions.reduce((a, b) => a + b.score, 0) / sessions.length).toFixed(1)
    : null;

  const STATS = [
    { label: "Sessions Done",   value: sessions.length,           icon: "🎯" },
    { label: "Coding Solved",   value: codingSessions.length,     icon: "💻" },
    { label: "Behavioral Done", value: behavioralSessions.length, icon: "🎤" },
    { label: "Avg AI Score",    value: avgScore ? `${avgScore}/10` : "—", icon: "🤖" },
  ];

  const recentSessions = sessions.slice(0, 5);

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  };

  const getSessionIcon = (type) => {
    if (type === "coding")     return "💻";
    if (type === "behavioral") return "🎤";
    if (type === "interview")  return "🎯";
    return "📝";
  };

  const handleLogout = () => {
    logoutUser();
    navigate("/");
  };

  return (
    <div className="dash-page">

      {/* ── Sidebar ── */}
      <aside className="dash-sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">⚡</div>
          <span>InterviewAI</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${location.pathname === item.route ? "active" : ""}`}
              onClick={() => navigate(item.route)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {/* Streak pill in sidebar */}
          {streak?.current > 0 && (
            <div className="sidebar-streak" onClick={() => navigate("/profile")} title="View your streak">
              <span className="sidebar-streak-icon">🔥</span>
              <span className="sidebar-streak-text">{streak.current} day streak</span>
            </div>
          )}

          <div
            className="sidebar-user"
            onClick={() => navigate("/profile")}
            style={{ cursor: "pointer" }}
          >
            <div className="user-avatar">{user?.name?.charAt(0) || "J"}</div>
            <div className="user-info">
              <span className="user-name">{user?.name || "Jane Doe"}</span>
              <span className="user-badge">{user?.plan || "Free Plan"}</span>
            </div>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Log out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="dash-main">

        {/* Header */}
        <header className="dash-header">
          <div className="header-left">
            <h1 className="dash-greeting">
              Welcome back, {user?.name?.split(" ")[0] || "there"} 👋
            </h1>
            <p className="dash-subtext">Ready to ace your next interview?</p>
          </div>
          <div className="header-right">
            {streak?.current > 0 && (
              <div className="header-streak" onClick={() => navigate("/profile")}>
                <span>🔥</span>
                <span>{streak.current} day streak</span>
              </div>
            )}
            <div className="header-badge">
              <span className="badge-dot" />
              AI Online
            </div>
          </div>
        </header>

        {/* Stats */}
        <div className="stats-grid">
          {STATS.map((s) => (
            <div className="stat-card" key={s.label}>
              <span className="stat-icon">{s.icon}</span>
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>

        {/* ── Daily Challenge ── */}
        <h2 className="section-title">Today's Challenge</h2>
        <div style={{ marginBottom: "40px" }}>
          <DailyChallenge />
        </div>

        {/* Quick Actions */}
        <h2 className="section-title">Start Practicing</h2>
        <div className="actions-grid">
          {QUICK_ACTIONS.map((action) => (
            <div
              className={`action-card ${action.color}`}
              key={action.title}
              onClick={() => navigate(action.route)}
            >
              <div className="action-icon">{action.icon}</div>
              <div className="action-body">
                <div className="action-top">
                  <h3 className="action-title">{action.title}</h3>
                  <span className="action-tag">{action.tag}</span>
                </div>
                <p className="action-desc">{action.desc}</p>
              </div>
              <div className="action-arrow">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                  <polyline points="12 5 19 12 12 19"/>
                </svg>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Sessions */}
        <div className="recent-header">
          <h2 className="section-title" style={{ margin: 0 }}>Recent Sessions</h2>
          {sessions.length > 0 && (
            <button className="view-all-btn" onClick={() => navigate("/history")}>
              View all →
            </button>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <div className="empty-sessions">
            <span className="empty-icon">📭</span>
            <p>No sessions yet — start practicing above!</p>
          </div>
        ) : (
          <div className="recent-list">
            {recentSessions.map((s) => (
              <div key={s.id} className="recent-item">
                <div className={`recent-type ${s.type}`}>
                  {getSessionIcon(s.type)}
                  {s.type.charAt(0).toUpperCase() + s.type.slice(1)}
                </div>
                <div className="recent-info">
                  <span className="recent-question">{s.question}</span>
                  <span className="recent-date">{formatDate(s.date)}</span>
                </div>
                <div className={`recent-score ${s.score >= 8 ? "high" : s.score >= 5 ? "mid" : "low"}`}>
                  {s.score}<span>/10</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tips */}
        <h2 className="section-title" style={{ marginTop: "40px" }}>Tips to Get Started</h2>
        <div className="tips-grid">
          {[
            { num: "01", tip: "Start with Coding Interview to practice DSA problems with real-time AI feedback." },
            { num: "02", tip: "Use Behavioral section to practice STAR-method answers — try voice input!" },
            { num: "03", tip: "Try Interview Mode for a full simulated interview across any topic you choose." },
          ].map((t) => (
            <div className="tip-card" key={t.num}>
              <span className="tip-num">{t.num}</span>
              <p className="tip-text">{t.tip}</p>
            </div>
          ))}
        </div>

      </main>
    </div>
  );
}

export default Dashboard;