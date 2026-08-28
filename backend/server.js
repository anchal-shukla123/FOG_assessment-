/**
 * server.js
 * HTTP server entry point.
 * Starts the Express app on the configured port.
 */

"use strict";

require("dotenv").config();
const app = require("./app");
const config = require("./config/config");
const { ensureDir } = require("./utils/fileUtils");

// Ensure required directories exist on startup
ensureDir(config.uploadDir);
ensureDir(config.outputDir);
ensureDir(config.inputDir);

const server = app.listen(config.port, () => {
  console.log("=========================================");
  console.log(" CV Scoreboard Extraction API");
  console.log(`  Mode   : ${config.nodeEnv}`);
  console.log(`  Port   : ${config.port}`);
  console.log(`  Output : ${config.outputDir}`);
  console.log("=========================================");
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("\nSIGINT received. Shutting down...");
  server.close(() => {
    process.exit(0);
  });
});

module.exports = server;
