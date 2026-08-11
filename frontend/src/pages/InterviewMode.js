import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FILTER_CATEGORIES } from "../data/interviewFilters";
import { useApp } from "../context/AppContext";
import { interviewApi } from "../services/api";
import "./InterviewMode.css";

export default function InterviewMode() {
  const navigate = useNavigate();
  const { addSession, token } = useApp();

  const [selectedFilters, setSelectedFilters] = useState([]);
  const [projectPrompt, setProjectPrompt]     = useState("");
  const [questionCount, setQuestionCount]     = useState(10);
  const [difficulty, setDifficulty]           = useState("mixed");

  const [stage, setStage]               = useState("setup");
  const [questions, setQuestions]       = useState([]);
  const [currentIdx, setCurrentIdx]     = useState(0);
  const [answers, setAnswers]           = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [timeLeft, setTimeLeft]         = useState(120);
  const [timerActive, setTimerActive]   = useState(false);
  const [isListening, setIsListening]   = useState(false);
  const [inputMode, setInputMode]       = useState("text");
  const [generateError, setGenerateError] = useState("");

  const [results, setResults]       = useState([]);
  const [overallScore, setOverallScore] = useState(null);

  const timerRef      = useRef(null);
  const recognitionRef = useRef(null);
  const answerRef     = useRef(null);

  useEffect(() => {
    if (timerActive && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0 && timerActive) {
      handleNextQuestion(true);
    }
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerActive, timeLeft]);

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const timerPercent = (timeLeft / 120) * 100;
  const timerColor = timeLeft > 60 ? "#30a46c" : timeLeft > 30 ? "#f76b15" : "#e5484d";

  const toggleFilter = (id) =>
    setSelectedFilters((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );

  // ── Generate questions via BACKEND → Claude ──
  const handleStartInterview = async () => {
    if (selectedFilters.length === 0) {
      alert("Please select at least one topic.");
      return;
    }
    setStage("loading");
    setGenerateError("");

    try {
      const data = await interviewApi.generateQuestions(
        {
          filters: selectedFilters,
          count: questionCount,
          difficulty,
          projectPrompt: selectedFilters.includes("project") ? projectPrompt : "",
        },
        token
      );

      if (!data || !Array.isArray(data.questions)) {
        throw new Error("Invalid response from server");
      }

      setQuestions(data.questions);
      setAnswers(new Array(data.questions.length).fill(""));
      setStage("interview");
      setCurrentIdx(0);
      setCurrentAnswer("");
      setTimeLeft(120);
      setTimerActive(true);
    } catch (err) {
      setGenerateError(err.message || "Failed to generate questions. Please try again.");
      setStage("setup");
    }
  };

  // ── Voice ──
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Voice not supported. Try Chrome."); return; }
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    let final = currentAnswer;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += (final ? " " : "") + t;
        else interim = t;
      }
      setCurrentAnswer(final + (interim ? " " + interim : ""));
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const handleNextQuestion = (timedOut = false) => {
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); }
    clearTimeout(timerRef.current);
    setTimerActive(false);
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] =
      timedOut && !currentAnswer ? "[No answer — timed out]" : currentAnswer;
    setAnswers(updatedAnswers);
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setCurrentAnswer("");
      setTimeLeft(120);
      setTimerActive(true);
    } else {
      handleReviewAll(updatedAnswers);
    }
  };

  const handleSkip = () => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = "[Skipped]";
    setAnswers(updatedAnswers);
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); }
    clearTimeout(timerRef.current);
    setTimerActive(false);
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setCurrentAnswer("");
      setTimeLeft(120);
      setTimerActive(true);
    } else {
      handleReviewAll(updatedAnswers);
    }
  };

  // ── Review via BACKEND → Claude ──
  const handleReviewAll = async (finalAnswers) => {
    setStage("review");
    try {
      const data = await interviewApi.reviewAnswers(
        { questions, answers: finalAnswers },
        token
      );
      setResults(data.evaluations);
      setOverallScore(data);
      addSession({
        type: "interview",
        question: `Interview Mode — ${selectedFilters
          .map((id) => FILTER_CATEGORIES.find((f) => f.id === id)?.label)
          .join(", ")} (${questions.length} Qs)`,
        score: data.overall_score,
      });
      setStage("results");
    } catch (err) {
      // Fallback scoring if backend fails
      console.error("Review failed:", err);
      const evaluations = questions.map((q, i) => {
        const ans = finalAnswers[i] || "";
        const skipped = ans === "[Skipped]" || ans === "[No answer — timed out]";
        const wc = ans.trim().split(/\s+/).filter(Boolean).length;
        return {
          id: i + 1,
          score: skipped ? 0 : wc < 10 ? 3 : wc < 30 ? 6 : 8,
          verdict: skipped ? "Skipped" : wc < 10 ? "Poor" : wc < 30 ? "Partial" : "Good",
          feedback: skipped ? "No answer provided." : "Answer evaluated locally.",
          ideal_answer_hint: q.hint || "",
        };
      });
      const avg = Math.round(evaluations.reduce((a, b) => a + b.score, 0) / evaluations.length);
      const fallback = {
        overall_score: avg,
        overall_summary: "Review completed with fallback scoring.",
        hire_recommendation: avg >= 8 ? "Strong Yes" : avg >= 6 ? "Yes" : avg >= 4 ? "Maybe" : "No",
        evaluations,
      };
      setResults(fallback.evaluations);
      setOverallScore(fallback);
      addSession({
        type: "interview",
        question: `Interview Mode — ${selectedFilters
          .map((id) => FILTER_CATEGORIES.find((f) => f.id === id)?.label)
          .join(", ")} (${questions.length} Qs)`,
        score: fallback.overall_score,
      });
      setStage("results");
    }
  };

  const handleRetry = () => {
    setStage("setup");
    setQuestions([]);
    setAnswers([]);
    setCurrentIdx(0);
    setCurrentAnswer("");
    setResults([]);
    setOverallScore(null);
    setSelectedFilters([]);
    setProjectPrompt("");
    setGenerateError("");
  };

  return (
    <div className="im-page">
      <header className="im-topbar">
        <div className="topbar-left">
          <button className="back-btn" onClick={() => navigate("/dashboard")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Dashboard
          </button>
          <div className="topbar-brand">
            <span>⚡</span><span>InterviewAI</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-page">Interview Mode</span>
          </div>
        </div>
        {stage === "interview" && (
          <div className="topbar-progress">
            <span className="progress-text">{currentIdx + 1} / {questions.length}</span>
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
            </div>
          </div>
        )}
      </header>

      {/* SETUP */}
      {stage === "setup" && (
        <div className="im-body setup-body">
          <div className="setup-hero">
            <div className="setup-hero-icon">🎯</div>
            <h1 className="setup-title">Interview Mode</h1>
            <p className="setup-subtitle">
              AI generates {questionCount} unique personalized questions based on your chosen topics.
              Every session is different. Answer via text or voice — then get a full AI review.
            </p>
          </div>

          {generateError && (
            <div className="generate-error">{generateError}</div>
          )}

          <div className="setup-section">
            <h3 className="setup-section-title">Choose Topics <span className="required">*</span></h3>
            <div className="filter-grid">
              {FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  className={`filter-card ${selectedFilters.includes(cat.id) ? "selected" : ""} color-${cat.color}`}
                  onClick={() => toggleFilter(cat.id)}
                >
                  <span className="filter-icon">{cat.icon}</span>
                  <span className="filter-label">{cat.label}</span>
                  <span className="filter-desc">{cat.desc}</span>
                  {selectedFilters.includes(cat.id) && <span className="filter-check">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {selectedFilters.includes("project") && (
            <div className="setup-section">
              <h3 className="setup-section-title">Describe Your Project</h3>
              <textarea
                className="project-prompt-input"
                placeholder="e.g. I built an e-commerce platform using React, Node.js, and MongoDB with cart, payment gateway, and real-time inventory..."
                value={projectPrompt}
                onChange={(e) => setProjectPrompt(e.target.value)}
                rows={4}
              />
              <p className="setup-hint">AI will generate questions specific to your project's tech stack and decisions.</p>
            </div>
          )}

          <div className="setup-section setup-options-row">
            <div className="setup-option">
              <label className="option-label">Number of Questions</label>
              <div className="option-chips">
                {[5, 10, 15].map((n) => (
                  <button key={n} className={`option-chip ${questionCount === n ? "active" : ""}`} onClick={() => setQuestionCount(n)}>{n}</button>
                ))}
              </div>
            </div>
            <div className="setup-option">
              <label className="option-label">Difficulty</label>
              <div className="option-chips">
                {["easy", "medium", "hard", "mixed"].map((d) => (
                  <button key={d} className={`option-chip ${difficulty === d ? "active" : ""} diff-${d}`} onClick={() => setDifficulty(d)}>
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button className="start-btn" onClick={handleStartInterview} disabled={selectedFilters.length === 0}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Start Interview
          </button>
        </div>
      )}

      {/* LOADING */}
      {stage === "loading" && (
        <div className="im-body center-body">
          <div className="loading-card">
            <div className="loading-orb">
              <div className="orb-ring" /><div className="orb-ring" style={{ animationDelay: "0.3s" }} /><div className="orb-ring" style={{ animationDelay: "0.6s" }} />
              <span className="orb-icon">🤖</span>
            </div>
            <h2 className="loading-title">AI is generating your questions...</h2>
            <p className="loading-sub">
              Creating {questionCount} unique questions on: <strong>{selectedFilters.map((id) => FILTER_CATEGORIES.find((f) => f.id === id)?.label).join(", ")}</strong>
            </p>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        </div>
      )}

      {/* INTERVIEW */}
      {stage === "interview" && questions.length > 0 && (
        <div className="im-body interview-body">
          <div className="interview-layout">
            <div className="question-panel">
              <div className="timer-row">
                <div className="timer-circle-wrap">
                  <svg className="timer-svg" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="#1e1e2e" strokeWidth="4"/>
                    <circle cx="24" cy="24" r="20" fill="none" stroke={timerColor} strokeWidth="4"
                      strokeDasharray={`${2 * Math.PI * 20}`}
                      strokeDashoffset={`${2 * Math.PI * 20 * (1 - timerPercent / 100)}`}
                      strokeLinecap="round"
                      style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
                    />
                  </svg>
                  <span className="timer-text" style={{ color: timerColor }}>{formatTime(timeLeft)}</span>
                </div>
                <div className="timer-meta">
                  <span className="q-progress">Question {currentIdx + 1} of {questions.length}</span>
                  <span className={`q-topic-badge topic-${questions[currentIdx]?.type}`}>{questions[currentIdx]?.topic}</span>
                </div>
              </div>

              <div className="q-card">
                <div className="q-number-label">Q{currentIdx + 1}</div>
                <p className="q-text">{questions[currentIdx]?.question}</p>
              </div>

              <details className="hint-details">
                <summary className="hint-summary">💡 Show hint</summary>
                <p className="hint-text">{questions[currentIdx]?.hint}</p>
              </details>

              <div className="mini-qlist">
                {questions.map((_, i) => (
                  <div key={i} className={`mini-q-dot ${
                    i < currentIdx ? (answers[i] === "[Skipped]" ? "skipped" : "answered") : i === currentIdx ? "current" : "upcoming"
                  }`} />
                ))}
              </div>
            </div>

            <div className="answer-panel">
              <div className="answer-panel-header">
                <span className="answer-label">Your Answer</span>
                <div className="input-mode-toggle">
                  <button className={`mode-btn ${inputMode === "text" ? "active" : ""}`} onClick={() => { setInputMode("text"); if (isListening) toggleVoice(); }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    Text
                  </button>
                  <button className={`mode-btn ${inputMode === "voice" ? "active" : ""}`} onClick={() => setInputMode("voice")}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                    Voice
                  </button>
                </div>
              </div>

              {inputMode === "voice" && (
                <div className="voice-strip">
                  <button className={`mic-btn ${isListening ? "listening" : ""}`} onClick={toggleVoice}>
                    {isListening ? (
                      <><span className="mic-pulse" /><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg> Stop</>
                    ) : (
                      <><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg> Record</>
                    )}
                  </button>
                  {isListening && <span className="listening-text">Listening... speak clearly</span>}
                </div>
              )}

              <textarea ref={answerRef} className="answer-textarea"
                placeholder="Type your answer here, or use voice input above..."
                value={currentAnswer} onChange={(e) => setCurrentAnswer(e.target.value)} rows={10} />

              <div className="answer-actions">
                <button className="skip-btn" onClick={handleSkip}>Skip →</button>
                <button className="next-btn" onClick={() => handleNextQuestion(false)}>
                  {currentIdx + 1 === questions.length ? "Finish & Get Review 🏁" : "Next Question →"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW LOADING */}
      {stage === "review" && (
        <div className="im-body center-body">
          <div className="loading-card">
            <div className="loading-orb">
              <div className="orb-ring" /><div className="orb-ring" style={{ animationDelay: "0.3s" }} /><div className="orb-ring" style={{ animationDelay: "0.6s" }} />
              <span className="orb-icon">📊</span>
            </div>
            <h2 className="loading-title">AI is evaluating your answers...</h2>
            <p className="loading-sub">Reviewing all {questions.length} answers. This takes a moment.</p>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        </div>
      )}

      {/* RESULTS */}
      {stage === "results" && overallScore && (
        <div className="im-body results-body">
          <div className={`results-banner score-${overallScore.overall_score >= 8 ? "high" : overallScore.overall_score >= 5 ? "mid" : "low"}`}>
            <div className="banner-left">
              <div className="big-score">
                <span className="big-score-num">{overallScore.overall_score}</span>
                <span className="big-score-den">/10</span>
              </div>
              <div className="banner-info">
                <h2 className="banner-title">Interview Complete</h2>
                <p className="banner-summary">{overallScore.overall_summary}</p>
                <div className={`hire-badge rec-${overallScore.hire_recommendation.toLowerCase().replace(/ /g, "-")}`}>
                  Hire Recommendation: <strong>{overallScore.hire_recommendation}</strong>
                </div>
              </div>
            </div>
            <div className="banner-meta">
              <div className="banner-stat"><span>{questions.length}</span><label>Questions</label></div>
              <div className="banner-stat"><span>{results.filter((r) => r.verdict === "Good").length}</span><label>Good Answers</label></div>
              <div className="banner-stat"><span>{results.filter((r) => r.verdict === "Skipped").length}</span><label>Skipped</label></div>
            </div>
          </div>

          <div className="results-list">
            {questions.map((q, i) => {
              const ev = results[i];
              if (!ev) return null;
              return (
                <div key={i} className={`result-card verdict-${ev.verdict.toLowerCase()}`}>
                  <div className="result-header">
                    <div className="result-left">
                      <span className="result-q-num">Q{i + 1}</span>
                      <span className={`result-verdict verdict-badge-${ev.verdict.toLowerCase()}`}>{ev.verdict}</span>
                      <span className="result-topic">{q.topic}</span>
                    </div>
                    <div className={`result-score rs-${ev.score >= 8 ? "high" : ev.score >= 5 ? "mid" : "low"}`}>
                      {ev.score}<span>/10</span>
                    </div>
                  </div>
                  <p className="result-question">{q.question}</p>
                  <div className="result-answer-wrap">
                    <span className="result-answer-label">Your answer:</span>
                    <p className="result-answer-text">{answers[i] || "—"}</p>
                  </div>
                  <div className="result-feedback">{ev.feedback}</div>
                  <details className="ideal-answer-details">
                    <summary>📌 Ideal answer hint</summary>
                    <p>{ev.ideal_answer_hint}</p>
                  </details>
                </div>
              );
            })}
          </div>

          <div className="results-actions">
            <button className="retry-btn" onClick={handleRetry}>Try Again</button>
            <button className="home-btn" onClick={() => navigate("/dashboard")}>Back to Dashboard</button>
          </div>
        </div>
      )}
    </div>
  );
}