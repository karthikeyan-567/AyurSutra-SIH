import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AyurSutraLogin from "./components/AyurSutraLogin";
import AyurSutraSignup from "./components/AyurSutraSignup";
import PractitionerDashboard from "./pages/PractitionerDashboard"; // ✅ import dashboard

export default function App() {
  return (
    <div className="app">
      <Routes>
        {/* Default route -> login */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Auth routes */}
        <Route path="/login" element={<AyurSutraLogin />} />
        <Route path="/signup" element={<AyurSutraSignup />} />

        {/* Dashboard route */}
        <Route path="/dashboard" element={<PractitionerDashboard />} />

        {/* Catch-all -> login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}
