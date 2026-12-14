import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import connectDB from "./MongoDB/connection.js";
import usersRouter from "./routes/users.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 10000;

/* ---------------- Security & perf middleware ---------------- */
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());

/* ---------------- CORS allowlist ---------------- */
const configured = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...configured,
    "https://protfolio-frontend-ytfj.onrender.com",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // curl, Postman, mobile
      if (allowedOrigins.includes(origin)) return callback(null, true);
      console.warn("🚫 CORS blocked origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: false,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept"],
  })
);

app.use(express.json({ limit: "100kb" }));

/* ---------------- Rate limiting ---------------- */
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX || 100),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many requests. Please try again later." },
});
app.use("/api", limiter);

/* ---------------- Health / root ---------------- */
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

/* ---------------- 404 + error handlers ---------------- */
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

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
      console.log(`📡 Allowed CORS origins:`);
      allowedOrigins.forEach((o) => console.log(`   - ${o}`));
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
};

start();