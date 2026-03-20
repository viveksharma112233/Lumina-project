require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const { Server } = require("socket.io");
const rateLimit = require("express-rate-limit");

// Import Routes & Models
const apiRoutes = require("./src/routes/apiRoutes");
const User = require("./src/models/User");
const Incident = require("./src/models/Incident");
const Settings = require("./src/models/Settings");

const app = express();
const server = http.createServer(app);

// ==========================================
// 1. SECURITY & MIDDLEWARE
// ==========================================
app.use(helmet());
app.use(express.json());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    message: "Too many requests from this IP, please try again later.",
  },
});
app.use("/api/", apiLimiter);

// ==========================================
// 2. SOCKET.IO SETUP
// ==========================================
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  socket.on("join-dashboard", (role) => {
    socket.join(role);
    console.log(`👤 Socket ${socket.id} joined room: ${role}`);
  });
  socket.on("disconnect", () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

app.set("io", io);

// ==========================================
// 3. LIVE DATA STREAMER (RESPECTS SETTINGS!)
// ==========================================
setInterval(async () => {
  try {
    // 🛑 Check if Admin turned on Maintenance Mode
    const settings = await Settings.findOne();
    if (settings && settings.maintenanceMode) {
      return; // Freezes the dashboard charts! No data sent.
    }

    const mockMetrics = {
      timestamp: new Date(),
      cpu: Math.floor(Math.random() * 25) + 10,
      memory: Math.floor(Math.random() * 20) + 50,
      latency: Math.floor(Math.random() * 50) + 20,
    };

    io.emit("live-metrics", mockMetrics);
  } catch (error) {
    // Silently ignore DB fetch errors in the interval
  }
}, 2000);

// ==========================================
// 4. DATABASE CONNECTION
// ==========================================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas Connected Successfully"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err.message));

// ==========================================
// 5. ROUTES & WEBHOOKS
// ==========================================
app.get("/health", (req, res) =>
  res.status(200).json({ status: "healthy", timestamp: new Date() }),
);

app.use("/api", apiRoutes);

// 🧠 AI WEBHOOK (100% FUNCTIONAL BUSINESS LOGIC)
app.post("/api/webhook/ml-prediction", async (req, res) => {
  const predictionData = req.body;
  const { cpu, memory, latency } = predictionData.metrics;

  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = {
        maintenanceMode: false,
        cpuThreshold: 85,
        memoryThreshold: 80,
        emailAlerts: true,
      };
    }

    // 🛑 1. MAINTENANCE MODE CHECK
    if (settings.maintenanceMode) {
      console.log("🛑 AI Alert blocked: System is in Maintenance Mode.");
      return res
        .status(200)
        .json({ message: "Ignored: Maintenance mode active." });
    }

    // ⚙️ 2. THRESHOLD OVERRIDE LOGIC
    // It's a failure if the AI detected it, OR if the CPU/Memory breached the Admin's custom sliders
    const isAnomaly =
      predictionData.predictedFailure ||
      cpu >= settings.cpuThreshold ||
      memory >= settings.memoryThreshold;

    console.log(
      `🤖 ML Evaluation -> AI Says Anomaly: ${predictionData.predictedFailure} | Final Decision: ${isAnomaly ? "FAIL" : "PASS"}`,
    );

    if (isAnomaly) {
      const admin = await User.findOne({ role: "admin" });

      const newIncident = await Incident.create({
        title: "Auto-Alert: System Anomaly Detected",
        description: `Threshold Breach or ML detection. CPU was at ${cpu}% (Limit: ${settings.cpuThreshold}%) and Memory at ${memory}% (Limit: ${settings.memoryThreshold}%).`,
        severity: cpu >= 95 ? "critical" : "high", // Dynamic severity!
        metricsSnapshot: predictionData.metrics,
        createdBy: admin ? admin._id : null,
      });

      app.get("io").emit("new-incident", newIncident);

      // 📧 3. MOCK EMAIL ALERT CHECK
      if (settings.emailAlerts) {
        console.log("==========================================");
        console.log("📧 EMAIL DISPATCH TRIGGERED");
        console.log(`To: admin@lumina.com`);
        console.log(`Subject: URGENT: Server CPU at ${cpu}%`);
        console.log("==========================================");
      }
    }

    // Force the charts on the frontend to spike if it's an anomaly
    app.get("io").emit("ml-alert", {
      ...predictionData,
      predictedFailure: isAnomaly,
    });

    res
      .status(200)
      .json({ message: "Prediction processed dynamically based on settings." });
  } catch (error) {
    console.error("Webhook Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ==========================================
// 6. START SERVER
// ==========================================
app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err.stack);
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Lumina Backend API running on port ${PORT}`);
});
