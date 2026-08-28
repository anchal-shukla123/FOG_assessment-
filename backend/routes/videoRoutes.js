/**
 * videoRoutes.js
 * Express router for all /api/video/* endpoints.
 * Multer middleware handles multipart file uploads.
 */

"use strict";

const express = require("express");
const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const config = require("../config/config");
const { ensureDir } = require("../utils/fileUtils");
const controller = require("../controllers/videoController");
const { multerErrorHandler } = require("../middleware/errorMiddleware");

const router = express.Router();

// ── Multer storage configuration ─────────────────────────────────────────────
ensureDir(config.uploadDir);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueId}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (
    config.supportedExtensions.includes(ext) ||
    config.supportedMimeTypes.includes(file.mimetype) ||
    file.mimetype.startsWith("video/") ||
    file.mimetype === "application/octet-stream"
  ) {
    cb(null, true);
  } else {
    cb(
      Object.assign(new Error(`Unsupported file type '${ext}'.`), { code: "UNSUPPORTED_TYPE" }),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024 },
});

// ── Routes ────────────────────────────────────────────────────────────────────

/** Upload a video file */
router.post("/upload", upload.single("video"), multerErrorHandler, controller.uploadVideo);

/** Start processing a previously uploaded video */
router.post("/process", controller.processVideo);

/** Get processing status for a job */
router.get("/status/:jobId", controller.getStatus);

/** Get full results for a completed job */
router.get("/results/:jobId", controller.getResults);

/** Download JSON output */
router.get("/download/:jobId/json", controller.downloadJson);

/** Download CSV output */
router.get("/download/:jobId/csv", controller.downloadCsv);

/** Stream processed (annotated) video */
router.get("/processed/:jobId", controller.getProcessedVideo);

module.exports = router;
