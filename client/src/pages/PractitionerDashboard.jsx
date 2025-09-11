// src/pages/PractitionerDashboard.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

/**
 * PractitionerDashboard.jsx
 * - Fetches logged-in user from backend (GET ${API_BASE}/auth/me)
 * - Redirects to /login if no token or auth fails
 * - Shows greeting using server user data (falls back to ayurUser localStorage)
 */

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const sessions = [
  { id: 1, name: "Rahul Patel", therapy: "Abhyanga", time: "9:00 AM", status: "scheduled" },
  { id: 2, name: "Priya Singh", therapy: "Shirodhara", time: "10:30 AM", status: "in-progress" },
  { id: 3, name: "Amit Sharma", therapy: "Panchakarma", time: "2:00 PM", status: "scheduled" },
  { id: 4, name: "Meera Reddy", therapy: "Nasya", time: "3:30 PM", status: "scheduled" }
];

const stats = [
  { title: "Today's Sessions", value: 8, note: "+2 from yesterday" },
  { title: "Active Patients", value: 24, note: "+5 this week" },
  { title: "Upcoming", value: 12, note: "Next 7 days" },
  { title: "Avg Progress", value: "84%", note: "+5% from last month" }
];

const notifications = [
  "Pre-procedure reminder for Rahul Patel (Abhyanga)",
  "Session completed: Priya Singh rated 5 stars",
  "New patient registration: Krishna Iyer"
];

export default function PractitionerDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    // fallback: maybe user was stored by old localStorage flow
    const fallback = (() => {
      try {
        const s = localStorage.getItem("ayurUser") || localStorage.getItem("user");
        return s ? JSON.parse(s) : null;
      } catch {
        return null;
      }
    })();

    if (!token) {
      // no token -> if fallback exists, use it; otherwise, go to login
      if (fallback) {
        setUser(fallback);
        setLoadingUser(false);
        return;
      }
      navigate("/login");
      return;
    }

    // fetch /auth/me
    (async () => {
      setLoadingUser(true);
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) {
          // token invalid or expired
          console.warn("Auth check failed:", data);
          // try fallback, else logout
          if (fallback) {
            setUser(fallback);
            setFetchError("Using cached user — please re-login if you see stale info.");
          } else {
            // clear auth and redirect
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("ayurUser");
            navigate("/login");
            return;
          }
        } else {
          // success: backend returns { user: { ... } }
          setUser(data.user || data);
          // keep localStorage consistent
          if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        }
      } catch (err) {
        console.error("Error fetching /auth/me:", err);
        // network error -> fall back if available
        if (fallback) {
          setUser(fallback);
          setFetchError("Network error — showing cached info.");
        } else {
          setFetchError("Network error — unable to fetch user. Try again later.");
        }
      } finally {
        setLoadingUser(false);
      }
    })();
  }, [navigate]);

  // compute display name and prefix if practitioner
  const rawName = user?.name || user?.displayName || "User";
  let displayName = rawName;
  if (user?.mode === "staff" || user?.role) {
    // consider role from server as authoritative
    const role = user.role || "";
    if (role === "Practitioner" && !/^dr\./i.test(displayName)) {
      displayName = `Dr. ${displayName}`;
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("ayurUser");
    navigate("/login");
  }

  if (loadingUser) {
    return (
      <div style={{ padding: 40, display: "flex", justifyContent: "center", alignItems: "center", minHeight: "50vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 18, marginBottom: 8 }}>Loading dashboard…</div>
          <div style={{ color: "#666" }}>Checking authentication and fetching your profile.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="dash-root">
      <aside className="dash-sidebar">
        <div className="brand">
          <div className="brand-icon">🌿</div>
          <div className="brand-text">AyurSutra</div>
        </div>

        <nav className="nav">
          <div className="nav-item active"><IconGrid /> Dashboard</div>
          <div className="nav-item"><IconUser /> Patients</div>
          <div className="nav-item"><IconCalendar /> Sessions</div>
          <div className="nav-item"><IconDocs /> Therapy Protocols</div>
          <div className="nav-item"><IconBell /> Notifications</div>
          <div className="nav-item"><IconChart /> Analytics</div>
          <div className="nav-item"><IconCog /> Settings</div>
        </nav>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <div>
            <div className="greeting">Good morning, {displayName}</div>
            <div className="subtitle">Welcome to your Practitioner dashboard</div>
            {fetchError && <div style={{ color: "#b33", fontSize: 13, marginTop: 6 }}>{fetchError}</div>}
          </div>

          <div className="header-actions">
            <button className="icon-btn" title="Notifications">🔔<span className="badge">3</span></button>
            <button className="profile" onClick={logout}>{displayName} ▾</button>
          </div>
        </header>

        <section className="stats-row">
          {stats.map((s) => (
            <div key={s.title} className="stat-card">
              <div className="stat-title">{s.title}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-note">{s.note}</div>
            </div>
          ))}
        </section>

        <section className="content-row">
          <div className="left-column">
            <div className="card sessions-card">
              <h3>Today's Sessions</h3>
              <p className="muted">Your scheduled therapy sessions for today</p>

              <div className="sessions-list">
                {sessions.map((s) => (
                  <div key={s.id} className="session-item">
                    <div className="session-left">
                      <div className={`status-dot ${s.status === "in-progress" ? "green" : "dark"}`} />
                      <div>
                        <div className="session-name">{s.name}</div>
                        <div className="session-therapy muted">{s.therapy}</div>
                      </div>
                    </div>

                    <div className="session-right">
                      <div className="session-time muted">{s.time}</div>
                      <div className={`pill ${s.status === "in-progress" ? "pill-green" : "pill-blue"}`}>{s.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card progress-card">
              <h3>Patient Progress Overview</h3>
              <p className="muted">Overall therapy progress for active patients</p>

              <div className="progress-list">
                <ProgressRow label="Panchakarma Programs" percent={75} />
                <ProgressRow label="Abhyanga Therapy" percent={90} />
                <ProgressRow label="Shirodhara Sessions" percent={85} />
              </div>
            </div>
          </div>

          <aside className="right-column">
            <div className="card quick-actions">
              <h4>Quick Actions</h4>
              <button className="primary-action">▶ Start Session</button>
              <button className="action">📝 Add Note</button>
              <button className="action">⟳ Reschedule</button>
            </div>

            <div className="card notifications-card">
              <h4>Notifications</h4>
              <div className="notifications-list">
                {notifications.map((n, i) => (
                  <div className="notification" key={i}>
                    {n}
                    <div className="notif-time muted"> {i === 0 ? "5 min ago" : i === 1 ? "1 hour ago" : "2 hours ago"}</div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}

/* small presentational components */
function ProgressRow({ label, percent }) {
  return (
    <div className="progress-row">
      <div className="progress-label">{label} <span className="progress-percent">{percent}%</span></div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/* inline icon placeholders (replace with SVGs if you want) */
function IconGrid() { return <span className="nav-svg">▦</span>; }
function IconUser() { return <span className="nav-svg">👤</span>; }
function IconCalendar() { return <span className="nav-svg">📅</span>; }
function IconDocs() { return <span className="nav-svg">📄</span>; }
function IconBell() { return <span className="nav-svg">🔔</span>; }
function IconChart() { return <span className="nav-svg">📊</span>; }
function IconCog() { return <span className="nav-svg">⚙️</span>; }
