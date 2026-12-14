import express from "express";
import User from "../MongoDB/model.js";

const router = express.Router();

/* ------------------------------------------------------------
   POST /api/contact  — create new submission
   ------------------------------------------------------------ */
router.post("/", async (req, res) => {
  try {
    const { fullname, email, address, message } = req.body || {};

    if (!fullname || !email || !address || !message) {
      return res.status(400).json({
        success: false,
        error: "All fields are required: fullname, email, address, message",
      });
    }

    const trimmedFullname = String(fullname).trim();
    const trimmedEmail = String(email).trim().toLowerCase();
    const trimmedAddress = String(address).trim();
    const trimmedMessage = String(message).trim();

    if (trimmedFullname.length < 2 || trimmedFullname.length > 100) {
      return res.status(400).json({ success: false, error: "Full name must be between 2 and 100 characters" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ success: false, error: "Invalid email" });
    }
    if (trimmedAddress.length < 5 || trimmedAddress.length > 500) {
      return res.status(400).json({ success: false, error: "Address must be between 5 and 500 characters" });
    }
    if (trimmedMessage.length < 10 || trimmedMessage.length > 2000) {
      return res.status(400).json({ success: false, error: "Message must be between 10 and 2000 characters" });
    }

    const saved = await User.create({
      fullname: trimmedFullname,
      email: trimmedEmail,
      address: trimmedAddress,
      message: trimmedMessage,
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for contacting me! I'll get back to you soon.",
      id: saved._id,
      timestamp: saved.createdAt,
    });
  } catch (err) {
    console.error("❌ Contact POST error:", err);
    if (err?.code === 11000) {
      return res.status(400).json({ success: false, error: "This email has already been used for submission." });
    }
    if (err?.name === "ValidationError") {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return res.status(400).json({ success: false, error: "Validation failed", details });
    }
    return res.status(500).json({ success: false, error: "Internal server error. Please try again later." });
  }
});

/* ------------------------------------------------------------
   GET /api/contact
   ------------------------------------------------------------ */
router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(String(req.query.limit || "10"), 10) || 10));
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      totalCount: total,
    });
  } catch (err) {
    console.error("❌ Contact GET error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch submissions" });
  }
});

/* ------------------------------------------------------------
   GET /api/contact/count  — BEFORE /:id
   ------------------------------------------------------------ */
router.get("/count", async (_req, res) => {
  try {
    const count = await User.countDocuments();
    res.json({ success: true, count });
  } catch (err) {
    console.error("❌ Count error:", err);
    res.status(500).json({ success: false, error: "Failed to count submissions" });
  }
});

/* ------------------------------------------------------------
   GET /api/contact/recent  — BEFORE /:id
   ------------------------------------------------------------ */
router.get("/recent", async (_req, res) => {
  try {
    const recent = await User.find().sort({ createdAt: -1 }).limit(5).lean();
    res.json({ success: true, data: recent, count: recent.length });
  } catch (err) {
    console.error("❌ Recent error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch recent submissions" });
  }
});

/* ------------------------------------------------------------
   GET /api/contact/:id
   ------------------------------------------------------------ */
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ success: false, error: "Submission not found" });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    console.error("❌ Single GET error:", err);
    if (err?.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid id" });
    }
    res.status(500).json({ success: false, error: "Failed to fetch submission" });
  }
});

export default router;