import React, { useState, useRef, useEffect, useCallback } from "react";
import { interviewApi } from "../services/api";
import "./AIInterviewRunner.css";

const TIMER_SECONDS = 150; // 2.5 minutes per question

/**
 * AIInterviewRunner — Shared interview engine used by:
 *   - CompanyInterview
 *   - DSAInterview
 *   - (future: ResumeInterview, JDInterview)
 *
 * Props:
 *   questions      — array of question objects from AI service
 *   sessionTitle   — display title in topbar
 *   companyName    — optional company display name
 *   companyColor   — accent color
 *   interviewType  — "company" | "dsa" | "resume" | "jd"
 *   onComplete(sessionData) — called when review is complete
 *   onExit()       — called when user exits
 *   token          — JWT token for backend calls
 */
export default function AIInterviewRunner({
  questions = [],
  sessionTitle = "AI Interview",
  companyName,
  companyColor = "#4f46e5",
  interviewType = "company",
  exactMatch = true,
  notice = null,
  onComplete,
  onExit,
  token,
}) {
  const [stage, setStage]             = useState("interview"); // interview | reviewing | results
  const [currentIdx, setCurrentIdx]   = useState(0);
  const [answers, setAnswers]         = useState(() => new Array(questions.length).fill(""));
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [timeLeft, setTimeLeft]       = useState(TIMER_SECONDS);
  const [timerActive, setTimerActive] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [inputMode, setInputMode]     = useState("text");
  const [results, setResults]         = useState([]);
  const [overallScore, setOverallScore] = useState(null);

  const timerRef      = useRef(null);
  const recognitionRef = useRef(null);

  // ── Timer ──
  useEffect(() => {
    if (timerActive && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0 && timerActive) {
      moveNext(true);
    }
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerActive, timeLeft]);

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const timerPercent = (timeLeft / TIMER_SECONDS) * 100;
  const timerColor = timeLeft > 90 ? "#22c55e" : timeLeft > 45 ? "#f59e0b" : "#ef4444";
  const circumference = 2 * Math.PI * 22;

  // ── Voice ──
  const toggleVoice = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Voice input not supported. Try Chrome."); return; }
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
  }, [isListening, currentAnswer]);

  const stopVoice = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // ── Navigation ──
  const moveNext = useCallback(
    (timedOut = false) => {
      stopVoice();
      clearTimeout(timerRef.current);
      setTimerActive(false);

      const updatedAnswers = [...answers];
      updatedAnswers[currentIdx] =
        timedOut && !currentAnswer ? "[No answer — timed out]" : currentAnswer;
      setAnswers(updatedAnswers);

      if (currentIdx + 1 < questions.length) {
        setCurrentIdx((i) => i + 1);
        setCurrentAnswer("");
        setTimeLeft(TIMER_SECONDS);
        setTimerActive(true);
      } else {
        submitForReview(updatedAnswers);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [answers, currentIdx, currentAnswer, questions.length, stopVoice]
  );

  const handleSkip = useCallback(() => {
    stopVoice();
    clearTimeout(timerRef.current);
    setTimerActive(false);
    const updatedAnswers = [...answers];
    updatedAnswers[currentIdx] = "[Skipped]";
    setAnswers(updatedAnswers);

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setCurrentAnswer("");
      setTimeLeft(TIMER_SECONDS);
      setTimerActive(true);
    } else {
      submitForReview(updatedAnswers);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, currentIdx, questions.length, stopVoice]);

  // ── Review ──
  const submitForReview = async (finalAnswers) => {
    setStage("reviewing");
    try {
      const data = await interviewApi.reviewAnswers({ questions, answers: finalAnswers }, token);
      setResults(data.evaluations || []);
      setOverallScore(data);
      setStage("results");
      if (onComplete) onComplete({ overallScore: data.overall_score, evaluations: data.evaluations });
    } catch (err) {
      // Fallback local scoring if backend fails
      const evaluations = questions.map((q, i) => {
        const ans = finalAnswers[i] || "";
        const skipped = ans === "[Skipped]" || ans === "[No answer — timed out]";
        const wc = ans.trim().split(/\s+/).filter(Boolean).length;
        return {
          id: i + 1,
          score: skipped ? 0 : wc < 10 ? 3 : wc < 30 ? 6 : 8,
          verdict: skipped ? "Skipped" : wc < 10 ? "Poor" : wc < 30 ? "Partial" : "Good",
          feedback: skipped ? "No answer provided." : "Answer evaluated locally (AI service unavailable).",
          ideal_answer_hint: q.hint || "",
        };
      });
      const avg = Math.round(evaluations.reduce((a, b) => a + b.score, 0) / evaluations.length);
      const fallback = {
        overall_score: avg,
        overall_summary: "Review completed with fallback scoring (AI service unavailable).",
        hire_recommendation: avg >= 8 ? "Strong Yes" : avg >= 6 ? "Yes" : avg >= 4 ? "Maybe" : "No",
        evaluations,
      };
      setResults(fallback.evaluations);
      setOverallScore(fallback);
      setStage("results");
      if (onComplete) onComplete({ overallScore: fallback.overall_score, evaluations: fallback.evaluations });
    }
  };

  const wordCount = currentAnswer.trim().split(/\s+/).filter(Boolean).length;
  const q = questions[currentIdx] || {};

  // ── Interview Stage ──
  if (stage === "interview") {
    return (
      <div className="air-page">
        <header className="air-topbar">
          <div className="air-topbar-left">
            <button className="back-btn" onClick={onExit} style={{ background: "#1e1e2e", border: "1px solid #2a2a3e", color: "#94a3b8", padding: "8px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
              ✕ Exit
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 600 }}>
              <span>⚡</span><span style={{ color: "#818cf8" }}>{sessionTitle}</span>
              {companyName && <span style={{ color: "#64748b", fontSize: "13px" }}>· {companyName}</span>}
            </div>
          </div>
          <div className="air-topbar-center">
            <div className="air-progress-wrap">
              <span className="air-progress-text">{currentIdx + 1} / {questions.length}</span>
              <div className="air-progress-bar">
                <div className="air-progress-fill" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%`, background: companyColor || "linear-gradient(90deg,#4f46e5,#818cf8)" }} />
              </div>
            </div>
          </div>
        </header>

        <div className="air-interview-layout">
          {/* Question Panel */}
          <div className="air-question-panel">
            {/* Timer */}
            <div className="air-timer-row">
              <div className="air-timer-wrap">
                <svg className="air-timer-svg" viewBox="0 0 48 48">
                  <circle cx="24" cy="24" r="22" fill="none" stroke="#1e1e2e" strokeWidth="3"/>
                  <circle cx="24" cy="24" r="22" fill="none" stroke={timerColor} strokeWidth="3"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - timerPercent / 100)}
                    strokeLinecap="round"
                    style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
                  />
                </svg>
                <span className="air-timer-text" style={{ color: timerColor }}>{formatTime(timeLeft)}</span>
              </div>
              <div className="air-timer-meta">
                <span className="air-q-progress">Question {currentIdx + 1} of {questions.length}</span>
                <div>
                  <span className="air-q-topic">{q.topic || q.sub_topic || "General"}</span>
                  {q.difficulty && <span className={`air-q-difficulty-badge ${q.difficulty}`}>{q.difficulty}</span>}
                </div>
              </div>
            </div>

            {/* Notice Banner — shown on every question when fallback was used */}
            {!exactMatch && notice && currentIdx === 0 && (
              <div className="air-notice-banner">
                <span className="air-notice-icon">ℹ️</span>
                <p>{notice}</p>
              </div>
            )}

            {/* Question */}
            <div className="air-q-card">
              <div className="air-q-label">Q{currentIdx + 1}</div>
              <p className="air-q-text">{q.question || q.title}</p>
            </div>

            {/* DSA: Expected complexity */}
            {q.expected_complexity && (
              <div className="air-complexity">
                <div className="air-complexity-item">Time: <strong>{q.expected_complexity.time}</strong></div>
                <div className="air-complexity-item">Space: <strong>{q.expected_complexity.space}</strong></div>
              </div>
            )}

            {/* Hint */}
            {q.hint && (
              <details className="air-hint-details">
                <summary>💡 Show hint</summary>
                <p className="air-hint-text">{q.hint}</p>
              </details>
            )}

            {/* Follow-up teaser (DSA) */}
            {q.follow_up && (
              <details className="air-hint-details">
                <summary>🔄 Follow-up question (peek)</summary>
                <p className="air-hint-text">{q.follow_up}</p>
              </details>
            )}

            {/* Question dots */}
            <div className="air-q-dots">
              {questions.map((_, i) => (
                <div key={i} className={`air-dot ${
                  i < currentIdx ? (answers[i] === "[Skipped]" ? "skipped" : "answered")
                  : i === currentIdx ? "current" : "upcoming"
                }`} />
              ))}
            </div>
          </div>

          {/* Answer Panel */}
          <div className="air-answer-panel">
            <div className="air-answer-header">
              <span className="air-answer-label">Your Answer</span>
              <div className="air-mode-toggle">
                <button className={`air-mode-btn ${inputMode === "text" ? "active" : ""}`}
                  onClick={() => { setInputMode("text"); if (isListening) stopVoice(); }}>
                  ✏️ Text
                </button>
                <button className={`air-mode-btn ${inputMode === "voice" ? "active" : ""}`}
                  onClick={() => setInputMode("voice")}>
                  🎤 Voice
                </button>
              </div>
            </div>

            {inputMode === "voice" && (
              <div className="air-voice-strip">
                <button className={`air-mic-btn ${isListening ? "listening" : ""}`} onClick={toggleVoice}>
                  {isListening ? "⏹ Stop Recording" : "🎤 Start Recording"}
                </button>
                {isListening && <span className="air-listening-text">Listening... speak clearly</span>}
              </div>
            )}

            <textarea
              className="air-textarea"
              placeholder={interviewType === "dsa"
                ? "Explain your approach, write pseudocode or actual code, discuss time/space complexity..."
                : "Type your answer here, or use voice input above. Be specific and use examples..."}
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              rows={12}
            />

            <div className={`air-word-count ${wordCount >= 30 ? "good" : ""}`}>
              {wordCount} words{wordCount >= 30 ? " ✓" : " (aim for 30+)"}
            </div>

            <div className="air-actions">
              <button className="air-skip-btn" onClick={handleSkip}>Skip →</button>
              <button className="air-next-btn" onClick={() => moveNext(false)}
                style={{ background: `linear-gradient(135deg, ${companyColor || "#4f46e5"}, #7c3aed)` }}>
                {currentIdx + 1 === questions.length ? "Finish & Get Review 🏁" : "Next Question →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Reviewing Stage ──
  if (stage === "reviewing") {
    return (
      <div className="air-page">
        <div className="air-body">
          <div className="air-reviewing">
            <div style={{ width: 80, height: 80, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {[0, 0.3, 0.6].map((delay, i) => (
                <div key={i} style={{
                  position: "absolute", inset: i * 8, borderRadius: "50%",
                  border: "2px solid transparent",
                  borderTopColor: "#818cf8",
                  animation: `air-spin 1.${2-i}s linear infinite`,
                  animationDelay: `${delay}s`,
                }} />
              ))}
              <span style={{ fontSize: 24, zIndex: 1 }}>📊</span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 600, color: "#e2e8f0" }}>AI is evaluating your answers...</h2>
            <p style={{ color: "#64748b", fontSize: 15, textAlign: "center" }}>Reviewing all {questions.length} answers. This takes a moment.</p>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 0.2, 0.4].map((delay, i) => (
                <span key={i} style={{
                  width: 8, height: 8, borderRadius: "50%", background: "#4f46e5", display: "block",
                  animation: `air-pulse 1.4s ease-in-out ${delay}s infinite`,
                }} />
              ))}
            </div>
            <style>{`
              @keyframes air-spin { to { transform: rotate(360deg); } }
              @keyframes air-pulse { 0%,80%,100%{transform:scale(0.8);opacity:0.5} 40%{transform:scale(1.2);opacity:1} }
            `}</style>
          </div>
        </div>
      </div>
    );
  }

  // ── Results Stage ──
  if (stage === "results" && overallScore) {
    const scoreClass = overallScore.overall_score >= 8 ? "high" : overallScore.overall_score >= 5 ? "mid" : "low";
    return (
      <div className="air-page">
        <header className="air-topbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 600 }}>
            <span>⚡</span><span style={{ color: "#818cf8" }}>{sessionTitle} — Results</span>
          </div>
          <button onClick={onExit} style={{ background: "#1e1e2e", border: "1px solid #2a2a3e", color: "#94a3b8", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13 }}>
            Back to Dashboard
          </button>
        </header>

        <div className="air-results-body">
          {/* Banner */}
          <div className={`air-results-banner ${scoreClass}`}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div className={`air-big-score ${scoreClass}`}>
                <span className="air-big-score-num">{overallScore.overall_score}</span>
                <span className="air-big-score-den">/10</span>
              </div>
              <div className="air-banner-info">
                <h2 className="air-banner-title">Interview Complete</h2>
                <p className="air-banner-summary">{overallScore.overall_summary}</p>
                <div className="air-hire-badge">
                  Recommendation: <strong>{overallScore.hire_recommendation}</strong>
                </div>
              </div>
            </div>
            <div className="air-banner-stats">
              <div className="air-banner-stat">
                <span>{questions.length}</span><label>Questions</label>
              </div>
              <div className="air-banner-stat">
                <span>{results.filter((r) => r.verdict === "Good").length}</span><label>Good</label>
              </div>
              <div className="air-banner-stat">
                <span>{results.filter((r) => r.verdict === "Skipped").length}</span><label>Skipped</label>
              </div>
            </div>
          </div>

          {/* Per-question results */}
          <div className="air-results-list">
            {questions.map((q, i) => {
              const ev = results[i];
              if (!ev) return null;
              const vClass = (ev.verdict || "poor").toLowerCase();
              const sClass = ev.score >= 8 ? "high" : ev.score >= 5 ? "mid" : "low";
              return (
                <div key={i} className={`air-result-card verdict-${vClass}`}>
                  <div className="air-result-header">
                    <div className="air-result-left">
                      <span className="air-result-qnum">Q{i + 1}</span>
                      <span className={`air-verdict-badge ${vClass}`}>{ev.verdict}</span>
                      <span className="air-result-topic">{q.topic || q.sub_topic}</span>
                    </div>
                    <div className={`air-result-score ${sClass}`}>
                      {ev.score}<span>/10</span>
                    </div>
                  </div>
                  <p className="air-result-question">{q.question || q.title}</p>
                  <div className="air-result-answer-wrap">
                    <span className="air-result-answer-label">Your answer:</span>
                    <p className="air-result-answer-text">{answers[i] || "—"}</p>
                  </div>
                  <div className="air-result-feedback">{ev.feedback}</div>
                  <details className="air-ideal-details">
                    <summary>📌 Ideal answer hint</summary>
                    <p>{ev.ideal_answer_hint || ev.ideal_answer}</p>
                  </details>
                </div>
              );
            })}
          </div>

          <div className="air-results-actions">
            <button className="air-retry-btn" onClick={() => window.location.reload()}>Try Again</button>
            <button className="air-home-btn" onClick={onExit}>Back to Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
