// server.js — single-file backend (improved & robust)
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();

/* ---------- Basic sanity checks for required ENV ---------- */
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ayursutra";
const JWT_SECRET = process.env.JWT_SECRET || "change_this_in_production";
const CLIENT_URL = process.env.CLIENT_URL || "*";
const PORT = parseInt(process.env.PORT || "5000", 10);

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is not set. Please create server/.env with MONGO_URI.");
  process.exit(1);
}
if (!JWT_SECRET || JWT_SECRET === "change_this_in_production") {
  console.warn("⚠️  JWT_SECRET is not set to a secure value. Use a strong secret in production.");
}

/* ---------- Middlewares ---------- */
app.use(helmet());
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "20kb" })); // keep body small for auth routes

/* ---------- MongoDB connection with simple retry logic ---------- */
async function connectWithRetry(uri, attempts = 5) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await mongoose.connect(uri);
      console.log("✅ MongoDB connected");
      return;
    } catch (err) {
      console.error(`MongoDB connection attempt ${i} failed:`, err.message);
      if (i === attempts) {
        console.error("❌ All MongoDB connection attempts failed.");
        throw err;
      }
      // wait 1s before retry
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
}

connectWithRetry(MONGO_URI).catch((err) => {
  console.error("Exiting due to MongoDB connection failure.");
  process.exit(1);
});

mongoose.connection.on("disconnected", () => console.warn("⚠️ MongoDB disconnected"));
mongoose.connection.on("reconnected", () => console.log("🔁 MongoDB reconnected"));

/* ---------- User schema ---------- */
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // hashed
  role: { type: String, enum: ["Practitioner", "Receptionist", "Administrator", "Patient"], default: "Patient" },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);

/* ---------- Auth middleware ---------- */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

/* ---------- Routes ---------- */
// simple health check
app.get("/api/health", (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// signup
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password required" });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, role: role || "Patient" });

    const token = jwt.sign({ userId: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

    return res.status(201).json({ message: "User created", token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error("Signup error:", err);
    // handle duplicate key more clearly (race conditions)
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

// login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign({ userId: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

    return res.json({ message: "Login successful", token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// protected route: get current user
app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ user });
  } catch (err) {
    console.error("Get /me error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/* ---------- Graceful shutdown ---------- */
function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server gracefully...`);
  mongoose.connection.close(false, () => {
    console.log("Mongo connection closed.");
    process.exit(0);
  });
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

/* ---------- Start server ---------- */
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
server.on("error", (err) => {
  console.error("Server error:", err);
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} in use — try changing PORT in server/.env or stop the service using it.`);
  }
});
