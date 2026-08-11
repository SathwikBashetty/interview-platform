import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { authApi } from "../services/api";
import { useApp } from "../context/AppContext";
import "./auth.css";

const CODE_LENGTH = 6;

export default function VerifyEmail() {
  const [digits, setDigits]     = useState(Array(CODE_LENGTH).fill(""));
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [resent, setResent]     = useState(false);
  const [countdown, setCountdown] = useState(30);
  const inputRefs = useRef([]);
  const navigate  = useNavigate();
  const location  = useLocation();
  const { loginUser } = useApp();
  const email = location.state?.email || "your email";

  useEffect(() => {
    if (countdown === 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const nd = [...digits];
    nd[index] = value;
    setDigits(nd);
    setError("");
    if (value && index < CODE_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    const nd = [...digits];
    pasted.split("").forEach((ch, i) => { nd[i] = ch; });
    setDigits(nd);
    inputRefs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < CODE_LENGTH) { setError("Please enter the full 6-digit code."); return; }
    setLoading(true);
    try {
      // ── Backend call ──
      const data = await authApi.verifyOtp({ email, otp: code });
      if (data.error) { setError(data.error); setDigits(Array(CODE_LENGTH).fill("")); inputRefs.current[0]?.focus(); return; }
      loginUser(data.user, data.accessToken, data.refreshToken);
      navigate("/dashboard");
    } catch (err) {
      setError("Verification failed. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setResent(true);
    setCountdown(30);
    setError("");
    try { await authApi.resendOtp(email); } catch {}
    setTimeout(() => setResent(false), 3000);
  };

  return (
    <div className="auth-page">
      <div className="auth-card verify-card">
        <div className="auth-brand"><div className="brand-dot" /><span>InterviewAI</span></div>
        <div className="verify-icon">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="12" fill="rgba(91,91,214,0.12)" />
            <path d="M8 14l12 9 12-9" stroke="#5b5bd6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <rect x="8" y="12" width="24" height="17" rx="3" stroke="#5b5bd6" strokeWidth="1.8" fill="none"/>
          </svg>
        </div>
        <h1 className="auth-title">Check your inbox</h1>
        <p className="auth-subtitle">We sent a 6-digit code to<br /><strong className="verify-email-highlight">{email}</strong></p>
        {error  && <div className="auth-error">{error}</div>}
        {resent && <div className="auth-success">Code resent! Check your inbox.</div>}
        <form className="auth-form" onSubmit={handleVerify}>
          <div className="otp-group" onPaste={handlePaste}>
            {digits.map((digit, i) => (
              <input key={i} ref={(el) => (inputRefs.current[i] = el)}
                className={`otp-input ${error ? "otp-error" : ""} ${digit ? "otp-filled" : ""}`}
                type="text" inputMode="numeric" maxLength={1} value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)} autoFocus={i === 0} />
            ))}
          </div>
          <button type="submit" className={`auth-btn ${loading ? "loading" : ""}`} disabled={loading}>
            {loading ? <span className="spinner" /> : "Verify & Continue"}
          </button>
        </form>
        <p className="auth-footer">
          Didn't receive it?{" "}
          <button className={`resend-btn ${countdown > 0 ? "resend-disabled" : ""}`}
            onClick={handleResend} disabled={countdown > 0} type="button">
            {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
          </button>
        </p>
        <p className="auth-footer" style={{ marginTop: "8px" }}>
          <Link to="/signup">← Back to sign up</Link>
        </p>
      </div>
    </div>
  );
}