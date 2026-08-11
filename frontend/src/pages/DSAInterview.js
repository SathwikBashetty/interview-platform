import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { aiApi } from "../services/api";
import "./DSAInterview.css";
import AIInterviewRunner from "../components/AIInterviewRunner";

const DSA_TOPICS = [
  { id: "arrays",              name: "Arrays",           icon: "🔢", desc: "Subarrays, sliding window, prefix sum" },
  { id: "strings",             name: "Strings",          icon: "📝", desc: "Pattern matching, anagrams, palindromes" },
  { id: "linked_lists",        name: "Linked Lists",     icon: "🔗", desc: "Reversal, cycle detection, merging" },
  { id: "trees",               name: "Trees & Heaps",    icon: "🌳", desc: "BST, traversals, LCA, heap operations" },
  { id: "graphs",              name: "Graphs",           icon: "🕸️", desc: "BFS, DFS, shortest path, topological sort" },
  { id: "dynamic_programming", name: "DP",               icon: "🧠", desc: "Knapsack, LCS, LIS, coin change" },
  { id: "greedy",              name: "Greedy",           icon: "💡", desc: "Interval scheduling, activity selection" },
  { id: "backtracking",        name: "Backtracking",     icon: "↩️", desc: "N-Queens, subsets, permutations" },
  { id: "binary_search",       name: "Binary Search",    icon: "🔍", desc: "Search variants, search on answer" },
  { id: "sorting",             name: "Sorting",          icon: "📊", desc: "Merge sort, quick sort, radix, tim sort" },
  { id: "hashing",             name: "Hashing",          icon: "#️⃣", desc: "HashMaps, sets, rolling hash" },
  { id: "stacks_queues",       name: "Stacks & Queues",  icon: "📚", desc: "Monotonic stack, implement data structures" },
  { id: "tries",               name: "Tries",            icon: "🌐", desc: "Prefix trees, autocomplete, word search" },
  { id: "math",                name: "Math & Bits",      icon: "∑",  desc: "Bit manipulation, GCD, prime sieve" },
];

const COMPANIES = ["none", "google", "amazon", "microsoft", "meta", "flipkart"];

export default function DSAInterview() {
  const navigate = useNavigate();
  const { token, addSession } = useApp();

  const [selectedTopics, setSelectedTopics] = useState([]);
  const [difficulty, setDifficulty]         = useState("mixed");
  const [count, setCount]                   = useState(10);
  const [company, setCompany]               = useState("none");
  const [experience, setExperience]         = useState("fresher");
  const [error, setError]                   = useState("");

  const [stage, setStage]                   = useState("setup");
  const [questions, setQuestions]           = useState([]);

  const toggleTopic = (id) =>
    setSelectedTopics((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );

  const handleStart = async () => {
    if (selectedTopics.length === 0) { setError("Please select at least one topic."); return; }
    if (!token) { setError("Please log in to start."); return; }
    setError("");
    setStage("loading");
    try {
      const data = await aiApi.dsaInterview(
        {
          topics: selectedTopics,
          difficulty,
          count,
          company: company !== "none" ? company : null,
          experienceLevel: experience,
        },
        token
      );
      const qs = data?.data?.questions || data?.questions || [];
      if (!qs.length) throw new Error("No questions returned. Check if the AI service is running.");
      setQuestions(qs);
      setStage("interview");
    } catch (e) {
      setError(e.message || "Failed to generate DSA interview.");
      setStage("setup");
    }
  };

  const handleDone = (sessionData) => {
    const topicLabels = selectedTopics
      .map((id) => DSA_TOPICS.find((t) => t.id === id)?.name || id)
      .join(", ");
    addSession({
      type: "coding",
      question: `DSA Interview — ${topicLabels} (${count} questions)`,
      score: sessionData.overallScore || 7,
      topic: topicLabels,
    });
    setStage("done");
  };

  // ── Setup ──
  if (stage === "setup") {
    return (
      <div className="dsa-page">
        <header className="dsa-topbar">
          <div className="topbar-left">
            <button className="back-btn" onClick={() => navigate("/dashboard")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Dashboard
            </button>
            <div className="topbar-brand">
              <span>⚡</span><span>InterviewAI</span>
              <span className="topbar-divider">/</span>
              <span className="topbar-page">DSA Interview</span>
            </div>
          </div>
        </header>

        <div className="dsa-body">
          <div className="dsa-hero">
            <div className="dsa-hero-icon">🧩</div>
            <h1>DSA Interview Mode</h1>
            <p>AI generates algorithm and data structure problems tailored to your chosen topics, difficulty level, and target company's interview style.</p>
          </div>

          {error && <div className="dsa-error">⚠ {error}</div>}

          {/* Topic Grid */}
          <div className="dsa-section">
            <h2 className="dsa-section-title">Choose Topics</h2>
            <div className="topic-grid">
              {DSA_TOPICS.map((t) => (
                <button
                  key={t.id}
                  className={`topic-card ${selectedTopics.includes(t.id) ? "selected" : ""}`}
                  onClick={() => toggleTopic(t.id)}
                >
                  <span className="topic-icon">{t.icon}</span>
                  <div className="topic-name">{t.name}</div>
                  <div className="topic-desc">{t.desc}</div>
                  {selectedTopics.includes(t.id) && <span className="topic-check">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Selected summary */}
          {selectedTopics.length > 0 && (
            <div className="selected-topics-summary">
              <span style={{ fontSize: "13px", color: "#64748b", marginRight: "4px" }}>Selected:</span>
              {selectedTopics.map((id) => (
                <span key={id} className="selected-topic-pill">
                  {DSA_TOPICS.find((t) => t.id === id)?.name}
                </span>
              ))}
            </div>
          )}

          {/* Settings */}
          <div className="dsa-section">
            <h2 className="dsa-section-title">Settings</h2>
            <div className="dsa-options-row">
              <div className="dsa-option">
                <label>Number of Questions</label>
                <div className="option-chips">
                  {[5, 8, 10, 15].map((n) => (
                    <button key={n} className={`option-chip ${count === n ? "active" : ""}`} onClick={() => setCount(n)}>{n}</button>
                  ))}
                </div>
              </div>
              <div className="dsa-option">
                <label>Difficulty</label>
                <div className="option-chips">
                  {["easy", "medium", "hard", "mixed"].map((d) => (
                    <button key={d} className={`option-chip ${difficulty === d ? "active" : ""}`} onClick={() => setDifficulty(d)}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="dsa-option">
                <label>Experience Level</label>
                <div className="option-chips">
                  {["fresher", "junior", "mid", "senior"].map((l) => (
                    <button key={l} className={`option-chip ${experience === l ? "active" : ""}`} onClick={() => setExperience(l)}>
                      {l.charAt(0).toUpperCase() + l.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="dsa-section">
            <div className="dsa-option">
              <label>Company Style (optional — generates questions in that company's interview style)</label>
              <div className="option-chips">
                {COMPANIES.map((c) => (
                  <button key={c} className={`option-chip ${company === c ? "active" : ""}`} onClick={() => setCompany(c)}>
                    {c === "none" ? "General" : c.charAt(0).toUpperCase() + c.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button className="dsa-start-btn" onClick={handleStart} disabled={selectedTopics.length === 0}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Start DSA Interview ({selectedTopics.length} topic{selectedTopics.length !== 1 ? "s" : ""})
          </button>
        </div>
      </div>
    );
  }

  // ── Loading ──
  if (stage === "loading") {
    const topicNames = selectedTopics.map((id) => DSA_TOPICS.find((t) => t.id === id)?.name).join(", ");
    return (
      <div className="dsa-page">
        <div className="dsa-body">
          <div className="dsa-loading">
            <div className="loading-orb">
              <div className="orb-ring" /><div className="orb-ring" /><div className="orb-ring" />
              <span style={{ fontSize: "24px", zIndex: 1 }}>🧩</span>
            </div>
            <h2>Generating DSA Problems...</h2>
            <p>Creating {count} problems on: <strong style={{ color: "#38bdf8" }}>{topicNames}</strong></p>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        </div>
      </div>
    );
  }

  // ── Interview / Done ──
  if (stage === "interview" || stage === "done") {
    const topicLabels = selectedTopics.map((id) => DSA_TOPICS.find((t) => t.id === id)?.name).join(", ");
    return (
      <AIInterviewRunner
        questions={questions}
        sessionTitle={`DSA Interview — ${topicLabels}`}
        companyName={company !== "none" ? company.charAt(0).toUpperCase() + company.slice(1) : null}
        companyColor="#0ea5e9"
        onComplete={handleDone}
        onExit={() => navigate("/dashboard")}
        token={token}
        interviewType="dsa"
      />
    );
  }

  return null;
}
