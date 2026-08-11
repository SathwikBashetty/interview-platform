import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../services/api";
import "./auth.css";

export default function Signup() {
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const navigate = useNavigate();

  const strength = !password ? null
    : password.length < 6 ? "weak"
    : password.length < 10 || !/[A-Z]/.test(password) || !/[0-9]/.test(password) ? "medium"
    : "strong";

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    if (!name || !email || !password) { setError("Please fill in all fields."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      // ── Backend call ──
      const data = await authApi.signup({ name, email, password });
      if (data.error) { setError(data.error); return; }
      navigate("/verify-email", { state: { email } });
    } catch (err) {
      setError("Unable to connect to the server. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand"><div className="brand-dot" /><span>InterviewAI</span></div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Start for free today</p>
        {error && <div className="auth-error">{error}</div>}
        <form className="auth-form" onSubmit={handleSignup}>
          <div className="field-group">
            <label htmlFor="name">Full Name</label>
            <input id="name" type="text" placeholder="Jane Doe"
              value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div className="field-group">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div className="field-group">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" placeholder="Min. 6 characters"
              value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            {strength && (
              <div className="strength-bar">
                <div className={`strength-fill ${strength}`} />
                <span className={`strength-label ${strength}`}>{strength}</span>
              </div>
            )}
          </div>
          <button type="submit" className={`auth-btn ${loading ? "loading" : ""}`} disabled={loading}>
            {loading ? <span className="spinner" /> : "Create Account"}
          </button>
        </form>
        <p className="auth-footer">Already have an account? <Link to="/">Sign in</Link></p>
      </div>
    </div>
  );
}