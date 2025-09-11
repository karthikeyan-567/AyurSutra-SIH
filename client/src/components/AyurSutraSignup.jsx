// src/components/AyurSutraSignup.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AyurSutra.css"; // adjust path if needed

// Use Vite env variable (must start with VITE_)
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AyurSutraSignup() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("patient"); // "patient" or "staff"
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "Practitioner",
    dob: "",
    gender: "",
    address: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
    setErrors((s) => ({ ...s, [name]: "" }));
  }

  function validate() {
    const err = {};
    if (!form.name.trim()) err.name = "Name is required";
    if (!form.email.trim()) err.email = "Email is required";
    if (!form.password) err.password = "Password is required";
    if (form.password !== form.confirmPassword) err.confirmPassword = "Passwords do not match";
    if (mode === "patient") {
      if (!form.dob) err.dob = "Date of birth required";
      if (!form.gender) err.gender = "Select gender";
    }
    return err;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    const err = validate();
    if (Object.keys(err).length) {
      setErrors(err);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          role: mode === "staff" ? form.role : "Patient",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // backend message (e.g. email taken)
        setErrors({ api: data.message || "Signup failed" });
        return;
      }

      // Save token & user
      if (data.token) localStorage.setItem("token", data.token);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

      // Also save ayurUser for compatibility with other UI code
      const savedUser = {
        name: data.user?.name || form.name,
        displayName: data.user?.name || form.name,
        email: data.user?.email || form.email,
        phone: form.phone,
        mode,
        role: data.user?.role || (mode === "staff" ? form.role : "Patient"),
      };
      localStorage.setItem("ayurUser", JSON.stringify(savedUser));

      // navigate
      navigate("/dashboard");
    } catch (networkErr) {
      console.error("Signup network error:", networkErr);
      setErrors({ api: "Network error — please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="login-container">
        <div className="login-info">
          <h1 className="login-title">Create Account</h1>
          <p className="login-description">Sign up as a patient or staff to start using AyurSutra.</p>
        </div>

        <div className="login-card">
          <div className="login-card-inner">
            <div className="login-icon">🌿</div>
            <h2 className="welcome-text">Join AyurSutra</h2>
            <p className="welcome-sub">Fill the form below to create your account</p>

            <div className="toggle-wrapper" role="tablist" aria-label="signup type">
              <button type="button" className={`toggle-btn ${mode === "staff" ? "active" : ""}`} onClick={() => setMode("staff")}>Staff</button>
              <button type="button" className={`toggle-btn ${mode === "patient" ? "active" : ""}`} onClick={() => setMode("patient")}>Patient</button>
            </div>

            {errors.api && (
              <div style={{ color: "crimson", marginBottom: 12, textAlign: "center" }}>{errors.api}</div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <label className="form-label">Name</label>
              <input name="name" className="form-input" value={form.name} onChange={onChange} placeholder="Full name" />
              {errors.name && <div style={{ color: "crimson", fontSize: 13 }}>{errors.name}</div>}

              <label className="form-label">Email</label>
              <input name="email" type="email" className="form-input" value={form.email} onChange={onChange} placeholder="you@example.com" />
              {errors.email && <div style={{ color: "crimson", fontSize: 13 }}>{errors.email}</div>}

              <label className="form-label">Phone</label>
              <input name="phone" className="form-input" value={form.phone} onChange={onChange} placeholder="+91 98xxxxxxx" />

              {mode === "patient" && (
                <>
                  <label className="form-label">Date of birth</label>
                  <input name="dob" type="date" className="form-input" value={form.dob} onChange={onChange} />
                  {errors.dob && <div style={{ color: "crimson", fontSize: 13 }}>{errors.dob}</div>}

                  <label className="form-label">Gender</label>
                  <select name="gender" className="form-input" value={form.gender} onChange={onChange}>
                    <option value="">Select gender</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                  {errors.gender && <div style={{ color: "crimson", fontSize: 13 }}>{errors.gender}</div>}
                </>
              )}

              {mode === "staff" && (
                <>
                  <label className="form-label">Role</label>
                  <select name="role" className="form-input" value={form.role} onChange={onChange}>
                    <option>Practitioner</option>
                    <option>Receptionist</option>
                    <option>Administrator</option>
                    <option>Physiotherapist</option>
                  </select>
                </>
              )}

              <label className="form-label">Password</label>
              <input name="password" type="password" className="form-input" value={form.password} onChange={onChange} placeholder="Create a password" />
              {errors.password && <div style={{ color: "crimson", fontSize: 13 }}>{errors.password}</div>}

              <label className="form-label">Confirm password</label>
              <input name="confirmPassword" type="password" className="form-input" value={form.confirmPassword} onChange={onChange} placeholder="Repeat password" />
              {errors.confirmPassword && <div style={{ color: "crimson", fontSize: 13 }}>{errors.confirmPassword}</div>}

              <button className="submit-btn" type="submit" disabled={loading}>
                {loading ? "Creating account..." : mode === "staff" ? "Create Staff Account" : "Create Patient Account"}
              </button>
            </form>

            <div className="links">
              <button
                style={{ background: "transparent", border: "none", color: "#2f5b3c", textDecoration: "underline", cursor: "pointer" }}
                onClick={() => navigate("/login")}
              >
                Have an account? Sign in
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
