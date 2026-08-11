import React, { useState, useRef } from "react";
import { useApp } from "../context/AppContext";
import { interviewApi } from "../services/api";
import { BEHAVIORAL_QUESTIONS } from "../data/behavioralQuestions";
import "./BehavioralInterview.css";

export default function BehavioralInterview() {
  const { addSession, token } = useApp();
  const [selectedQ, setSelectedQ] = useState(BEHAVIORAL_QUESTIONS[0]);
  const [answer, setAnswer] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const reviewRef = useRef(null);

  // Get unique categories
  const categories = ["All", ...new Set(BEHAVIORAL_QUESTIONS.map(q => q.category))];
  
  // Filter questions based on category
  const filteredQuestions = selectedCategory === "All" 
    ? BEHAVIORAL_QUESTIONS 
    : BEHAVIORAL_QUESTIONS.filter(q => q.category === selectedCategory);

  const handleWordCount = (text) => {
    const words = text.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(words.length);
    setAnswer(text);
  };

  const handleGetReview = async () => {
    if (wordCount < 20) {
      alert("Please write at least 20 words.");
      return;
    }
    setLoading(true);
    setReview(null);
    try {
      const parsed = await interviewApi.reviewBehavioral(
        {
          question: selectedQ.question,
          category: selectedQ.category,
          answer: answer,
        },
        token
      );
      setReview(parsed);
      addSession({ 
        type: "behavioral", 
        question: selectedQ.question, 
        category: selectedQ.category, 
        score: parsed.score 
      });
      setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (err) {
      setReview({ error: err.message || "Failed to get AI review. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const getScoreClass = (score) => {
    if (score >= 7) return 'high';
    if (score >= 5) return 'mid';
    return 'low';
  };

  const getWordCountClass = () => {
    if (wordCount >= 100) return 'good';
    if (wordCount >= 50) return 'mid';
    return 'low';
  };

  return (
    <div className="bi-page">
      {/* Topbar */}
      <div className="bi-topbar">
        <div className="topbar-left">
          <button className="back-btn" onClick={() => window.history.back()}>
            ← Back
          </button>
          <div className="topbar-brand">
            <span>InterviewAI</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-page">Behavioral Interview</span>
          </div>
        </div>
        <div className="ai-badge">
          <span className="ai-dot"></span>
          <span>AI Ready</span>
        </div>
      </div>

      {/* Body */}
      <div className="bi-body">
        {/* Sidebar */}
        <div className="bi-sidebar">
          <div className="sidebar-top">
            <span className="sidebar-title">Questions</span>
            <span className="sidebar-count">{filteredQuestions.length}</span>
          </div>
          
          {/* Category Filters */}
          <div className="cat-filters">
            {categories.map(cat => (
              <button
                key={cat}
                className={`cat-filter ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Question List */}
          <div className="q-list">
            {filteredQuestions.map((q, idx) => (
              <button
                key={q.id}
                className={`q-list-item ${selectedQ?.id === q.id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedQ(q);
                  setAnswer("");
                  setWordCount(0);
                  setReview(null);
                }}
              >
                <div className="q-cat-dot"></div>
                <div className="q-list-content">
                  <span className="q-cat-label">{q.category}</span>
                  <span className="q-list-text">{q.question.substring(0, 60)}...</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="bi-main">
          {/* Question Card */}
          <div className="question-card">
            <div className="question-card-header">
              <span className="q-number">Q{selectedQ?.id}</span>
              <span className="q-category-badge">{selectedQ?.category}</span>
            </div>
            <div className="question-text">{selectedQ?.question}</div>
            
            {/* Tips */}
            {selectedQ?.tips && selectedQ.tips.length > 0 && (
              <div className="tips-row">
                {selectedQ.tips.map((tip, idx) => (
                  <div key={idx} className="tip-chip">
                    <span className="tip-icon">💡</span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            )}
            
            {/* Follow-ups */}
            {selectedQ?.followUps && selectedQ.followUps.length > 0 && (
              <div className="followups">
                <span className="followups-label">Follow-ups:</span>
                {selectedQ.followUps.map((fu, idx) => (
                  <span key={idx} className="followup-chip">{fu}</span>
                ))}
              </div>
            )}
          </div>

          {/* STAR Guide */}
          <div className="star-guide">
            <div className="star-item">
              <span className="star-letter">S</span>
              <span className="star-word">Situation</span>
            </div>
            <div className="star-item">
              <span className="star-letter">T</span>
              <span className="star-word">Task</span>
            </div>
            <div className="star-item">
              <span className="star-letter">A</span>
              <span className="star-word">Action</span>
            </div>
            <div className="star-item">
              <span className="star-letter">R</span>
              <span className="star-word">Result</span>
            </div>
          </div>

          {/* Answer Card */}
          <div className="answer-card">
            <div className="answer-header">
              <span className="answer-label">Your Answer</span>
              <div className="input-mode-toggle">
                <button className="mode-btn active">
                  ✏️ Type
                </button>
                <button className="mode-btn">
                  🎙️ Voice
                </button>
              </div>
            </div>
            
            <textarea
              className="answer-textarea"
              value={answer}
              onChange={(e) => handleWordCount(e.target.value)}
              placeholder="Write your answer using the STAR method..."
              rows={12}
            />
            
            <div className="answer-footer">
              <div className={`word-count ${getWordCountClass()}`}>
                {wordCount} words (minimum 20)
              </div>
              <div className="answer-actions">
                <button 
                  className="clear-btn"
                  onClick={() => {
                    setAnswer("");
                    setWordCount(0);
                  }}
                >
                  Clear
                </button>
                <button 
                  className="review-btn" 
                  onClick={handleGetReview} 
                  disabled={loading || wordCount < 20}
                >
                  {loading ? (
                    <>
                      <span className="btn-spinner"></span>
                      Getting Review...
                    </>
                  ) : (
                    <>
                      🔍 Get AI Review
                    </>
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

                  {/* STAR Analysis */}
                  {review.star_analysis && (
                    <div className="review-block">
                      <div className="block-title">⭐ STAR Analysis</div>
                      <div className="star-analysis-grid">
                        <div className="star-analysis-item">
                          <span className="star-key">Situation</span>
                          <span className="star-val">{review.star_analysis.situation}</span>
                        </div>
                        <div className="star-analysis-item">
                          <span className="star-key">Task</span>
                          <span className="star-val">{review.star_analysis.task}</span>
                        </div>
                        <div className="star-analysis-item">
                          <span className="star-key">Action</span>
                          <span className="star-val">{review.star_analysis.action}</span>
                        </div>
                        <div className="star-analysis-item">
                          <span className="star-key">Result</span>
                          <span className="star-val">{review.star_analysis.result}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Strengths */}
                  {review.strengths && review.strengths.length > 0 && (
                    <div className="review-block">
                      <div className="block-title">✓ Strengths</div>
                      <ul className="review-list strengths">
                        {review.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Critical Points */}
                  {review.critical_points && review.critical_points.length > 0 && (
                    <div className="review-block">
                      <div className="block-title">⚠️ Critical Points</div>
                      <ul className="review-list critical">
                        {review.critical_points.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Improvements */}
                  {review.improvements && review.improvements.length > 0 && (
                    <div className="review-block">
                      <div className="block-title">→ Areas to Improve</div>
                      <ul className="review-list improvements">
                        {review.improvements.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Sample Opener */}
                  {review.sample_opener && (
                    <div className="review-block">
                      <div className="block-title">💡 Sample Opener</div>
                      <div className="sample-block">
                        <div className="sample-opener">{review.sample_opener}</div>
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