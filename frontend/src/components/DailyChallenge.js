import React, { useState, useRef } from "react";
import { useApp } from "../context/AppContext";
import { interviewApi } from "../services/api";
import "./DailyChallenge.css";

export default function DailyChallenge() {
  const {
    dailyChallenge,
    challengeLoading,
    challengeError,
    challengeCompleted,
    challengeReview,
    completeDailyChallenge,
    refetchChallenge,
    streak,
    token,
  } = useApp();

  const [expanded, setExpanded] = useState(false);
  const [answer, setAnswer] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });

  // ── Voice ──
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Voice not supported. Try Chrome."); return; }
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    let final = answer;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += (final ? " " : "") + t;
        else interim = t;
      }
      setAnswer(final + (interim ? " " + interim : ""));
    };
    rec.onend = () => setIsListening(false);
    rec.onerror  = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  // ── Submit + AI Review ──
  const handleSubmit = async () => {
    if (wordCount < 10) { alert("Please write at least 10 words."); return; }
    setReviewLoading(true);



    try {
      let parsed;
      if (dailyChallenge.type === "coding") {
        parsed = await interviewApi.reviewCoding(
          {
            title: dailyChallenge.title,
            difficulty: dailyChallenge.difficulty,
            description: dailyChallenge.description,
            code: answer,
            language: "text",
          },
          token
        );
      } else {
        parsed = await interviewApi.reviewBehavioral(
          {
            question: dailyChallenge.title,
            category: dailyChallenge.topic,
            answer: answer,
          },
          token
        );
      }
      completeDailyChallenge(parsed);
    } catch (err) {
      alert(err.message || "Failed to get AI review. Please try again.");
    } finally {
      setReviewLoading(false);
    }
  };

  // ── Loading state ──
  if (challengeLoading) {
    return (
      <div className="dc-card dc-loading-state">
        <div className="dc-loading-inner">
          <div className="dc-loading-orb">
            <span className="dc-orb-ring" />
            <span className="dc-orb-ring" style={{ animationDelay: "0.3s" }} />
            <span>🔥</span>
          </div>
          <div>
            <p className="dc-loading-title">Loading today's challenge...</p>
            <p className="dc-loading-sub">AI is picking your daily question</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Error state ──
  if (challengeError || !dailyChallenge) {
    return (
      <div className="dc-card dc-error-state">
        <div className="dc-error-inner">
          <span className="dc-error-icon">⚠️</span>
          <div>
            <p className="dc-error-title">Couldn't load today's challenge</p>
            <p className="dc-error-sub">Check your connection and try again.</p>
          </div>
          <button className="dc-retry-btn" onClick={refetchChallenge}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`dc-card ${challengeCompleted ? "completed" : ""}`}>
      {/* Top accent line */}
      <div className="dc-accent-line" />

      {/* Header */}
      <div
        className="dc-header"
        onClick={() => !challengeCompleted && setExpanded((e) => !e)}
      >
        <div className="dc-header-left">
          <div className="dc-flame">{challengeCompleted ? "✅" : "🔥"}</div>
          <div className="dc-header-info">
            <div className="dc-label-row">
              <span className="dc-label">Daily Challenge</span>
              <span className="dc-date">{today}</span>
            </div>
            <h3 className="dc-title">{dailyChallenge.title}</h3>
          </div>
        </div>
        <div className="dc-header-right">
          <span className={`dc-type-badge ${dailyChallenge.type}`}>
            {dailyChallenge.type === "coding" ? "💻" : "🎤"} {dailyChallenge.type}
          </span>
          <span className={`dc-diff diff-${dailyChallenge.difficulty?.toLowerCase()}`}>
            {dailyChallenge.difficulty}
          </span>
          {!challengeCompleted && (
            <span className={`dc-chevron ${expanded ? "open" : ""}`}>›</span>
          )}
        </div>
      </div>

      {/* Streak mini banner */}
      {streak.current > 0 && (
        <div className="dc-streak-mini">
          🔥 {streak.current} day streak — keep it going!
        </div>
      )}

      {/* ── Completed ── */}
      {challengeCompleted && challengeReview && (
        <div className="dc-completed-body">
          <div className="dc-completed-top">
            <div className="dc-completed-score">
              <span className={`dc-score-num ${
                challengeReview.score >= 8 ? "high" :
                challengeReview.score >= 5 ? "mid" : "low"
              }`}>
                {challengeReview.score}
              </span>
              <span className="dc-score-den">/10</span>
            </div>
            <div className="dc-completed-right">
              <span className={`dc-verdict verdict-${challengeReview.verdict?.toLowerCase().replace(/ /g,"-")}`}>
                {challengeReview.verdict}
              </span>
              <p className="dc-completed-feedback">{challengeReview.feedback}</p>
            </div>
          </div>
          <div className="dc-completed-details">
            <div className="dc-detail-item good">
              <span className="dc-detail-icon">✅</span>
              <p>{challengeReview.what_was_good}</p>
            </div>
            <div className="dc-detail-item improve">
              <span className="dc-detail-icon">💡</span>
              <p>{challengeReview.what_to_improve}</p>
            </div>
          </div>
          <p className="dc-comeback">Come back tomorrow for a new challenge!</p>
        </div>
      )}

      {/* ── Expanded answer area ── */}
      {!challengeCompleted && expanded && (
        <div className="dc-body">
          <div className="dc-meta-row">
            <span className="dc-topic">{dailyChallenge.topic}</span>
          </div>
          <p className="dc-description">{dailyChallenge.description}</p>

          <details className="dc-hint-block">
            <summary>💡 Show hint</summary>
            <p>{dailyChallenge.hint}</p>
          </details>

          <div className="dc-answer-wrap">
            <div className="dc-answer-header">
              <span className="dc-answer-label">Your Answer</span>
              <div className="dc-answer-controls">
                <button
                  className={`dc-mic-btn ${isListening ? "listening" : ""}`}
                  onClick={toggleVoice}
                >
                  {isListening
                    ? <><span className="dc-mic-pulse" /> Stop</>
                    : <>🎙 Voice</>
                  }
                </button>
                <span className={`dc-wordcount ${
                  wordCount < 10 ? "low" : wordCount < 40 ? "mid" : "good"
                }`}>
                  {wordCount} words
                </span>
              </div>
            </div>
            <textarea
              className="dc-textarea"
              placeholder={
                dailyChallenge.type === "coding"
                  ? "Describe your approach, algorithm, time & space complexity..."
                  : "Use the STAR method: Situation, Task, Action, Result..."
              }
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={5}
            />
          </div>

          <button
            className={`dc-submit-btn ${reviewLoading ? "loading" : ""}`}
            onClick={handleSubmit}
            disabled={reviewLoading || wordCount < 10}
          >
            {reviewLoading
              ? <><span className="dc-spinner" /> Getting AI Review...</>
              : <>Submit & Get Review ✨</>
            }
          </button>
        </div>
      )}
    </div>
  );
}