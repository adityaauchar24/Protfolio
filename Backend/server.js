import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./MongoDB/connection.js";
import usersRouter from "./routes/users.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 10000;

/* ---------------- CORS allowlist ---------------- */
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Also allow the hard-coded production frontend as a fallback
if (!allowedOrigins.includes("https://protfolio-frontend-ytfj.onrender.com")) {
  allowedOrigins.push("https://protfolio-frontend-ytfj.onrender.com");
}
// Allow localhost during dev
allowedOrigins.push("http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176");

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., curl, mobile apps)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // Log blocked origins so you can debug
      console.warn("🚫 CORS blocked origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: false,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept"],
  })
);

app.use(express.json({ limit: "100kb" }));

/* ---------------- Health check ---------------- */
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Portfolio backend is running",
    app: process.env.APP_NAME || "Aditya Auchar Portfolio Backend",
    version: process.env.APP_VERSION || "2.0.0",
    time: new Date().toISOString(),
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "portfolio-backend",
    time: new Date().toISOString(),
  });
});

/* ---------------- Routes ---------------- */
app.use("/api/contact", usersRouter);

/* ---------------- 404 handler ---------------- */
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

/* ---------------- Error handler ---------------- */
app.use((err, _req, res, _next) => {
  console.error("❌ Unhandled error:", err);
  res.status(500).json({
    success: false,
    error: err?.message || "Internal server error",
  });
});

/* ---------------- Start ---------------- */
const start = async () => {
  try {
    await connectDB();
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Server listening on http://0.0.0.0:${PORT}`);
      console.log(`📡 Allowed CORS origins: ${allowedOrigins.join(", ")}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
};

start();