/**
 * config.js
 * Centralized configuration loaded from environment variables.
 * All other modules should import from here rather than reading process.env directly.
 */

"use strict";

require("dotenv").config();
const path = require("path");

const config = {
  // Server
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",

  // Python CV pipeline
  pythonPath: process.env.PYTHON_PATH || "python",
  pythonScript: path.resolve(__dirname, "../../python/main.py"),

  // File paths (relative to project root)
  uploadDir: path.resolve(
    __dirname,
    "..",
    process.env.UPLOAD_DIR || "uploads"
  ),
  outputDir: path.resolve(
    __dirname,
    "..",
    process.env.OUTPUT_DIR || "../output"
  ),
  inputDir: path.resolve(
    __dirname,
    "..",
    process.env.INPUT_DIR || "../input"
  ),

  // Upload limits
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 500,

  // Supported video mime types
  supportedMimeTypes: ["video/mp4", "video/quicktime", "video/x-msvideo"],
  supportedExtensions: [".mp4", ".mov", ".avi"],

  // Processing timeout (ms)
  processingTimeoutMs: 10 * 60 * 1000, // 10 minutes
};

module.exports = config;
