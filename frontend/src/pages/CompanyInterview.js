import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { aiApi } from "../services/api";
import "./CompanyInterview.css";
import AIInterviewRunner from "../components/AIInterviewRunner";

const FEATURED_COMPANIES = [
  { id: "google",      name: "Google",      emoji: "🔵", tag: "FAANG",        color: "#4285F4" },
  { id: "amazon",      name: "Amazon",      emoji: "🟠", tag: "FAANG",        color: "#FF9900" },
  { id: "microsoft",   name: "Microsoft",   emoji: "🪟", tag: "FAANG",        color: "#00A4EF" },
  { id: "meta",        name: "Meta",        emoji: "🌐", tag: "FAANG",        color: "#0668E1" },
  { id: "oracle",      name: "Oracle",      emoji: "🔴", tag: "Enterprise",   color: "#C74634" },
  { id: "adobe",       name: "Adobe",       emoji: "🎨", tag: "Enterprise",   color: "#FF0000" },
  { id: "flipkart",    name: "Flipkart",    emoji: "🛒", tag: "E-Commerce",   color: "#2874F0" },
  { id: "walmart",     name: "Walmart",     emoji: "🏪", tag: "Retail Tech",  color: "#0071CE" },
  { id: "salesforce",  name: "Salesforce",  emoji: "☁️", tag: "SaaS",         color: "#00A1E0" },
  { id: "servicenow",  name: "ServiceNow",  emoji: "⚡", tag: "SaaS",         color: "#81B5A1" },
  { id: "accenture",   name: "Accenture",   emoji: "🟪", tag: "Consulting",   color: "#A100FF" },
  { id: "tcs",         name: "TCS",         emoji: "🔷", tag: "IT Services",  color: "#0033A0" },
  { id: "infosys",     name: "Infosys",     emoji: "🔹", tag: "IT Services",  color: "#007CC3" },
  { id: "cognizant",   name: "Cognizant",   emoji: "🔵", tag: "IT Services",  color: "#1B75BC" },
];

const QUESTION_TYPES = [
  { id: "coding",        label: "Coding",        icon: "💻" },
  { id: "behavioral",    label: "Behavioral",    icon: "🎤" },
  { id: "conceptual",    label: "Conceptual",    icon: "📚" },
  { id: "system_design", label: "System Design", icon: "🏛️" },
];

export default function CompanyInterview() {
  const navigate = useNavigate();
  const { token, addSession } = useApp();

  // Search / custom input state
  const [searchQuery, setSearchQuery]       = useState("");
  const [customCompany, setCustomCompany]   = useState("");

  // Setup state
  const [selected, setSelected]             = useState(null);
  const [count, setCount]                   = useState(10);
  const [difficulty, setDifficulty]         = useState("mixed");
  const [questionTypes, setQuestionTypes]   = useState(["coding", "behavioral", "conceptual"]);
  const [experience, setExperience]         = useState("fresher");
  const [error, setError]                   = useState("");

  // Flow state
  const [stage, setStage]                   = useState("setup"); // setup | loading | interview | done
  const [questions, setQuestions]           = useState([]);
  const [exactMatch, setExactMatch]         = useState(true);
  const [notice, setNotice]                 = useState(null);

  // Filter featured companies by search query
  const filteredCompanies = useMemo(() => {
    if (!searchQuery.trim()) return FEATURED_COMPANIES;
    return FEATURED_COMPANIES.filter(
      (c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.tag.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // If user has typed a custom company that is not in featured list
  const showCustomOption =
    searchQuery.trim().length > 1 &&
    !FEATURED_COMPANIES.some(
      (c) => c.name.toLowerCase() === searchQuery.trim().toLowerCase()
    );

  const selectCustom = () => {
    const name = searchQuery.trim();
    setCustomCompany(name);
    setSelected({ id: name.toLowerCase(), name, emoji: "🏢", tag: "Custom", color: "#818cf8" });
    setSearchQuery("");
  };

  const toggleType = (id) =>
    setQuestionTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );

  const handleStart = async () => {
    if (!selected) { setError("Please select or enter a company."); return; }
    if (!token)    { setError("Please log in to start an interview."); return; }
    setError("");
    setStage("loading");
    try {
      const data = await aiApi.companyInterview(
        {
          company: selected.id,
          role: "Software Engineer",
          count,
          difficulty,
          questionTypes,
          experienceLevel: experience,
        },
        token
      );
      const result = data?.data || data;
      const qs = result?.questions || [];
      if (!qs.length) throw new Error("No questions returned from AI service.");
      setQuestions(qs);
      setExactMatch(result?.exact_match !== false);
      setNotice(result?.notice || null);
      setStage("interview");
    } catch (e) {
      setError(e.message || "Failed to generate interview. Please ensure the AI service is running.");
      setStage("setup");
    }
  };

  const handleDone = (sessionData) => {
    addSession({
      type: "company",
      question: `${selected.name} Interview — ${count} questions (${difficulty})`,
      score: sessionData.overallScore || 7,
      topic: selected.name,
    });
    setStage("done");
  };

  // ── Setup Screen ──
  if (stage === "setup") {
    return (
      <div className="ci-page">
        <header className="ci-topbar">
          <div className="topbar-left">
            <button className="back-btn" onClick={() => navigate("/dashboard")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Dashboard
            </button>
            <div className="topbar-brand">
              <span>⚡</span><span>InterviewAI</span>
              <span className="topbar-divider">/</span>
              <span className="topbar-page">Company Interview</span>
            </div>
          </div>
        </header>

        <div className="ci-body">
          <div className="ci-hero">
            <div className="ci-hero-icon">🏢</div>
            <h1>Company-Specific Interview</h1>
            <p>Search from our curated knowledge base or enter any company in the world — AI tailors authentic interview questions for you.</p>
          </div>

          {error && <div className="ci-error">⚠ {error}</div>}

          {/* Search + Custom Input */}
          <div className="ci-section">
            <h2 className="ci-section-title">Choose Company</h2>
            <div className="ci-search-row">
              <div className="ci-search-box">
                <svg className="ci-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input
                  type="text"
                  className="ci-search-input"
                  placeholder="Search companies or type any company name..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setSelected(null); setCustomCompany(""); }}
                />
                {searchQuery && (
                  <button className="ci-search-clear" onClick={() => { setSearchQuery(""); setSelected(null); }}>×</button>
                )}
              </div>
              {showCustomOption && (
                <button className="ci-custom-btn" onClick={selectCustom}>
                  <span>🏢</span>
                  Use <strong>"{searchQuery.trim()}"</strong>
                  <span className="ci-custom-tag">AI Generated</span>
                </button>
              )}
            </div>

            {/* Featured Company Grid */}
            {filteredCompanies.length > 0 ? (
              <div className="company-grid">
                {filteredCompanies.map((c) => (
                  <button
                    key={c.id}
                    className={`company-card ${selected?.id === c.id ? "selected" : ""}`}
                    style={{ "--company-color": c.color }}
                    onClick={() => { setSelected(c); setCustomCompany(""); setSearchQuery(""); }}
                  >
                    <span className="company-emoji">{c.emoji}</span>
                    <div className="company-name">{c.name}</div>
                    <div className="company-tag">{c.tag}</div>
                    {selected?.id === c.id && <span className="company-check">✓</span>}
                  </button>
                ))}
              </div>
            ) : (
              <div className="ci-no-results">
                <span>🔍</span>
                <p>No featured company found for "<strong>{searchQuery}</strong>"</p>
                <p className="ci-no-results-sub">Click the button above to use it — Gemini will generate tailored questions.</p>
              </div>
            )}
          </div>

          {/* Options */}
          <div className="ci-section">
            <h2 className="ci-section-title">Interview Settings</h2>
            <div className="ci-options-row">
              <div className="ci-option">
                <label>Question Types</label>
                <div className="option-chips">
                  {QUESTION_TYPES.map((t) => (
                    <button
                      key={t.id}
                      className={`option-chip ${questionTypes.includes(t.id) ? "active" : ""}`}
                      onClick={() => toggleType(t.id)}
                    >
                      {t.icon} {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ci-option">
                <label>Number of Questions</label>
                <div className="option-chips">
                  {[5, 8, 10, 15].map((n) => (
                    <button key={n} className={`option-chip ${count === n ? "active" : ""}`} onClick={() => setCount(n)}>{n}</button>
                  ))}
                </div>
              </div>
              <div className="ci-option">
                <label>Difficulty</label>
                <div className="option-chips">
                  {["easy", "medium", "hard", "mixed"].map((d) => (
                    <button key={d} className={`option-chip ${difficulty === d ? "active" : ""}`} onClick={() => setDifficulty(d)}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="ci-section">
            <div className="ci-options-row" style={{ gridTemplateColumns: "1fr 2fr" }}>
              <div className="ci-option">
                <label>Experience Level</label>
                <div className="option-chips">
                  {["fresher", "junior", "mid", "senior"].map((l) => (
                    <button key={l} className={`option-chip ${experience === l ? "active" : ""}`} onClick={() => setExperience(l)}>
                      {l.charAt(0).toUpperCase() + l.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              {selected && (
                <div className="ci-option">
                  <label>Selected Company</label>
                  <div className="ci-selected-preview" style={{ borderColor: selected.color }}>
                    <span style={{ fontSize: "28px" }}>{selected.emoji}</span>
                    <div>
                      <div style={{ fontWeight: 600, color: "#e2e8f0" }}>{selected.name}</div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{selected.tag} · {count} questions · {difficulty}</div>
                    </div>
                    {selected.tag === "Custom" && (
                      <span className="ci-ai-badge">✨ AI Generated</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <button className="ci-start-btn" onClick={handleStart} disabled={!selected}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Start {selected ? `${selected.name}` : "Company"} Interview
          </button>
        </div>
      </div>
    );
  }

  // ── Loading ──
  if (stage === "loading") {
    return (
      <div className="ci-page">
        <div className="ci-body">
          <div className="ci-loading">
            <div className="loading-orb">
              <div className="orb-ring" /><div className="orb-ring" /><div className="orb-ring" />
              <span className="orb-icon">{selected.emoji}</span>
            </div>
            <h2>Generating {selected.name} Interview...</h2>
            <p>
              {FEATURED_COMPANIES.some(c => c.id === selected.id)
                ? `Retrieving ${selected.name}'s interview patterns, coding questions, and behavioral prompts from the knowledge base.`
                : `Gemini is analyzing ${selected.name}'s industry domain and engineering standards to generate tailored questions.`
              }
            </p>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        </div>
      </div>
    );
  }

  // ── Interview / Done — delegate to shared runner ──
  if (stage === "interview" || stage === "done") {
    return (
      <AIInterviewRunner
        questions={questions}
        sessionTitle={`${selected.name} Interview`}
        companyName={selected.name}
        companyColor={selected.color}
        exactMatch={exactMatch}
        notice={notice}
        onComplete={handleDone}
        onExit={() => navigate("/dashboard")}
        token={token}
      />
    );
  }

  return null;
}
