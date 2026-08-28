/**
 * app.js
 * Express application factory.
 * Registers middleware, routes, and error handlers.
 */

"use strict";

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const config = require("./config/config");
const videoRoutes = require("./routes/videoRoutes");
const { globalErrorHandler } = require("./middleware/errorMiddleware");

const app = express();
app.set("etag", false);

// Disable caching on all API responses
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

// ── Request logging ───────────────────────────────────────────────────────────
app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: [
      "http://localhost:5173",  // Vite default
      "http://localhost:3000",  // CRA fallback
      "http://127.0.0.1:5173",
    ],
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Body parsers ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Static file serving for output directory ──────────────────────────────────
// Allows the frontend to fetch processed video / extracted frames directly.
app.use("/output", express.static(path.resolve(config.outputDir)));

// ── API routes ────────────────────────────────────────────────────────────────
app.use("/api/video", videoRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "CV Scoreboard Extraction API is running.",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found.",
  });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use(globalErrorHandler);

module.exports = app;
