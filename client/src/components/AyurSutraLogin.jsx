// src/components/AyurSutraLogin.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

/**
 * Login component wired to backend:
 * - POST ${API_BASE}/api/auth/login  { email, password }
 * - On success stores token + user in localStorage and navigates to /dashboard
 *
 * Ensure you have a client/.env with:
 * VITE_API_URL=http://localhost:5000/api
 */
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AyurSutraLogin() {
  const [mode, setMode] = useState("staff"); // 'staff' | 'patient'
  const [name, setName] = useState("");       // optional for staff UI
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Practitioner");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (mode !== "staff") {
      alert("Patient login is not available here. Please sign up or contact the clinic.");
      return;
    }

    if (!email || !password) {
      setError("Please enter email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || "Login failed");
        setLoading(false);
        return;
      }

      const { token, user } = data;
      if (!token || !user) {
        setError("Invalid server response");
        setLoading(false);
        return;
      }

      // Persist token & user
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      // Keep ayurUser for compatibility with existing UI
      localStorage.setItem("ayurUser", JSON.stringify({
        name: user.name || name || "User",
        email: user.email,
        role: user.role || role,
        mode: "staff",
        displayName: user.name || name || "User"
      }));

      navigate("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="login-container">
        <div className="login-info">
          <h1 className="login-title">AyurSutra</h1>
          <p className="login-description">
            Panchakarma patient management — Staff login only.
          </p>
        </div>

        <div className="login-card">
          <div className="login-card-inner">
            <div className="login-icon">🌿</div>
            <h2 className="welcome-text">Welcome Back</h2>
            <p className="welcome-sub">Sign in to your account to continue</p>

            <div className="toggle-wrapper" role="tablist" aria-label="login type">
              <button
                type="button"
                className={`toggle-btn ${mode === "staff" ? "active" : ""}`}
                onClick={() => setMode("staff")}
              >
                Staff Login
              </button>
              <button
                type="button"
                className={`toggle-btn ${mode === "patient" ? "active" : ""}`}
                onClick={() => setMode("patient")}
              >
                Patient Login
              </button>
            </div>

            {error && (
              <div style={{ color: "crimson", marginBottom: 12, textAlign: "center" }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label className="form-label">Name</label>
              <input
                className="form-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name (optional)"
              />

              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                autoComplete="username"
              />

              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
              />

              {mode === "staff" && (
                <>
                  <label className="form-label">Role</label>
                  <select
                    className="form-input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option>Practitioner</option>
                    <option>Receptionist</option>
                    <option>Administrator</option>
                  </select>
                </>
              )}

              <button
                className="submit-btn"
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? "Signing in..." : (mode === "staff" ? "Staff Sign In" : "Patient Sign In")}
              </button>
            </form>

            <div className="links">
              <Link to="/signup">Don't have an account? Sign up</Link>
              <div style={{ marginTop: 6 }}>
                {mode === "staff" ? "Forgot password?" : "Patient login is not available."}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
