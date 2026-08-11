import React, { useState, useRef } from "react";
import { useApp } from "../context/AppContext";
import { interviewApi } from "../services/api";
import { QUESTIONS } from "../data/questions";
import "./CodingInterview.css";

export default function CodingInterview() {
  const { addSession, token } = useApp();
  const [selectedQ, setSelectedQ] = useState(QUESTIONS[0]);
  const [code, setCode] = useState(QUESTIONS[0]?.starter || "");
  const [language, setLanguage] = useState("javascript");
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState(null);
  const reviewRef = useRef(null);

  const handleGetReview = async () => {
    if (!code.trim() || code.trim() === selectedQ.starter.trim()) {
      alert("Please write your solution first!");
      return;
    }
    setLoading(true);
    setReview(null);
    try {
      const parsed = await interviewApi.reviewCoding(
        {
          title: selectedQ.title,
          difficulty: selectedQ.difficulty,
          description: selectedQ.description,
          code: code,
          language: language,
        },
        token
      );
      setReview(parsed);
      addSession({ type: "coding", question: selectedQ.title, score: parsed.score });
      setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (err) {
      setReview({ error: err.message || "Failed to get AI review. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyClass = (difficulty) => {
    if (!difficulty) return "";
    switch(difficulty.toLowerCase()) {
      case 'easy': return 'easy';
      case 'medium': return 'medium';
      case 'hard': return 'hard';
      default: return '';
    }
  };

  const getScoreClass = (score) => {
    if (score >= 7) return 'high';
    if (score >= 5) return 'mid';
    return 'low';
  };

  return (
    <div className="coding-interview-page">
      {/* Header */}
      <div className="coding-header">
        <h1>Coding Interview</h1>
        <div className="header-controls">
          <select 
            className="language-selector"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
          </select>
          <div className="ai-badge">
            <span className="ai-dot"></span>
            <span>AI Ready</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="coding-main">
        {/* Sidebar */}
        <div className="question-sidebar">
          <div className="sidebar-header">
            <h3>Problems</h3>
            <span className="question-count">{QUESTIONS.length}</span>
          </div>
          <div className="question-list">
            {QUESTIONS.map((q) => (
              <button
                key={q.id}
                className={`question-item ${selectedQ?.id === q.id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedQ(q);
                  setCode(q.starter);
                  setReview(null);
                }}
              >
                <div className={`question-difficulty difficulty-${getDifficultyClass(q.difficulty)}`}>
                  {q.difficulty}
                </div>
                <div className="question-title">{q.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="content-area">
          {/* Question Card */}
          <div className="question-card">
            <div className="question-header">
              <span className="question-id">#{selectedQ?.id}</span>
              <span className={`difficulty-badge ${getDifficultyClass(selectedQ?.difficulty)}`}>
                {selectedQ?.difficulty}
              </span>
              <span className="category-badge">{selectedQ?.category || "DSA"}</span>
            </div>
            <div className="question-title-text">{selectedQ?.title}</div>
            
            <div className="section-title">Description</div>
            <div className="description-text">{selectedQ?.description}</div>
            
            {selectedQ?.examples && (
              <>
                <div className="section-title">Examples</div>
                {selectedQ.examples.map((ex, idx) => (
                  <div key={idx} className="example-block">
                    <div className="example-input">Input: {ex.input}</div>
                    <div className="example-output">Output: {ex.output}</div>
                    {ex.explanation && <div className="example-output">Explanation: {ex.explanation}</div>}
                  </div>
                ))}
              </>
            )}
            
            {selectedQ?.constraints && (
              <>
                <div className="section-title">Constraints</div>
                <div className="constraints-list">
                  {selectedQ.constraints.map((c, idx) => (
                    <span key={idx} className="constraint-chip">{c}</span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Editor Card */}
          <div className="editor-card">
            <div className="editor-header">
              <span className="editor-label">Your Solution</span>
            </div>
            <textarea
              className="code-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={`Write your ${language} solution here...`}
              rows={15}
            />
            <div className="editor-footer">
              <div className={`char-count ${code.length > 500 ? 'good' : code.length > 200 ? 'mid' : 'low'}`}>
                {code.length} characters
              </div>
              <div className="editor-actions">
                <button 
                  className="clear-btn"
                  onClick={() => setCode(selectedQ?.starter || "")}
                >
                  Clear
                </button>
                <button 
                  className="review-btn" 
                  onClick={handleGetReview} 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="btn-spinner"></span>
                      Getting Review...
                    </>
                  ) : (
                    "Get AI Review"
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Review Section */}
          {review && (
            <div className="review-section" ref={reviewRef}>
              {review.error ? (
                <div className="review-error">{review.error}</div>
              ) : (
                <div className="review-content">
                  <div className="review-header-row">
                    <div className={`score-circle ${getScoreClass(review.score)}`}>
                      <span className="score-num">{review.score}</span>
                      <span className="score-denom">/10</span>
                    </div>
                    <div className="review-overall">
                      <div className="review-title">Overall Assessment</div>
                      <div className="review-overall-text">{review.overall}</div>
                    </div>
                  </div>

                  {/* Complexity */}
                  {(review.time_complexity || review.space_complexity) && (
                    <div className="review-block">
                      <div className="block-title">⏱️ Complexity Analysis</div>
                      <div className="complexity-grid">
                        {review.time_complexity && (
                          <div className="complexity-item">
                            <div className="complexity-key">Time Complexity</div>
                            <div className="complexity-value">{review.time_complexity}</div>
                          </div>
                        )}
                        {review.space_complexity && (
                          <div className="complexity-item">
                            <div className="complexity-key">Space Complexity</div>
                            <div className="complexity-value">{review.space_complexity}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Detailed Review */}
                  {review.review && (
                    <div className="review-block">
                      <div className="block-title">📝 Detailed Review</div>
                      <div className="review-overall-text">{review.review}</div>
                    </div>
                  )}

                  {/* Critical Points */}
                  {review.critical_points && review.critical_points.length > 0 && (
                    <div className="review-block">
                      <div className="block-title">⚠️ Critical Points</div>
                      <ul className="review-list critical">
                        {review.critical_points.map((point, i) => (
                          <li key={i}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Improvements */}
                  {review.improvements && review.improvements.length > 0 && (
                    <div className="review-block">
                      <div className="block-title">→ Suggested Improvements</div>
                      <ul className="review-list improvements">
                        {review.improvements.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Optimal Approach */}
                  {review.optimal_approach && (
                    <div className="review-block">
                      <div className="block-title">💡 Optimal Approach</div>
                      <div className="optimal-block">
                        <div className="optimal-text">{review.optimal_approach}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}