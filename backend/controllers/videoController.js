/**
 * videoController.js
 * MVC Controller: handles HTTP request/response for video processing endpoints.
 * Delegates business logic to services.
 */

"use strict";

const path = require("path");
const fs = require("fs");
const config = require("../config/config");
const { sendSuccess, sendError, sendBadRequest, sendNotFound } = require("../utils/responseUtils");
const { getExtension } = require("../utils/fileUtils");
const { runPythonPipeline } = require("../services/pythonService");
const { createJob, getJob, updateJob, JobStatus } = require("../services/videoService");
const { getJsonResult, getCsvPath, getProcessedVideoPath } = require("../services/outputService");

/**
 * POST /api/video/upload
 * Receives a video file via multipart/form-data.
 * Returns a jobId for subsequent processing.
 */
async function uploadVideo(req, res, next) {
  try {
    if (!req.file) {
      return sendBadRequest(res, "No video file provided. Use field name 'video'.");
    }

    const ext = getExtension(req.file.originalname);
    if (!config.supportedExtensions.includes(ext)) {
      return sendBadRequest(
        res,
        `Unsupported file format '${ext}'. Supported: ${config.supportedExtensions.join(", ")}`
      );
    }

    const job = createJob(req.file.path, req.file.originalname);

    return sendSuccess(res, {
      message: "Video uploaded successfully.",
      jobId: job.jobId,
      filename: req.file.originalname,
      size: req.file.size,
    }, 201);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/video/process
 * Starts the Python CV pipeline for an uploaded job.
 * Accepts: { jobId: string } in request body.
 */
async function processVideo(req, res, next) {
  try {
    const { jobId } = req.body;

    if (!jobId) {
      return sendBadRequest(res, "jobId is required in the request body.");
    }

    const job = getJob(jobId);
    if (!job) {
      return sendNotFound(res, `No job found with id: ${jobId}`);
    }

    if (job.status === JobStatus.PROCESSING) {
      return sendError(res, "This job is already being processed.", 409);
    }
    if (job.status === JobStatus.COMPLETED) {
      return sendSuccess(res, {
        message: "Processing already completed.",
        jobId,
        status: job.status,
      });
    }

    // Check that the video file still exists
    if (!fs.existsSync(job.videoPath)) {
      updateJob(jobId, JobStatus.FAILED, { error: "Uploaded video file not found on server." });
      return sendError(res, "Uploaded video file could not be located.", 500);
    }

    // Mark as processing and respond immediately (async processing)
    updateJob(jobId, JobStatus.PROCESSING);

    // Respond to the client right away
    sendSuccess(res, {
      message: "Processing started.",
      jobId,
      status: JobStatus.PROCESSING,
    });

    // Run pipeline asynchronously (do not await before responding)
    runPythonPipeline(job.videoPath, job.outputDir)
      .then((result) => {
        if (result.success) {
          updateJob(jobId, JobStatus.COMPLETED, { result });
          console.log(`[videoController] Job ${jobId} completed successfully.`);
        } else {
          updateJob(jobId, JobStatus.FAILED, { error: result.error || "Pipeline failed." });
          console.error(`[videoController] Job ${jobId} pipeline returned failure.`);
        }
      })
      .catch((err) => {
        updateJob(jobId, JobStatus.FAILED, { error: err.message });
        console.error(`[videoController] Job ${jobId} error: ${err.message}`);
      });

  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/video/status/:jobId
 * Returns the current processing status of a job.
 */
async function getStatus(req, res, next) {
  try {
    const { jobId } = req.params;
    const job = getJob(jobId);

    if (!job) {
      return sendNotFound(res, `No job found with id: ${jobId}`);
    }

    // Auto-complete if output file already exists on disk
    if (job.status !== JobStatus.COMPLETED) {
      const jsonPath = path.join(job.outputDir, "scoreboard_data.json");
      if (fs.existsSync(jsonPath)) {
        updateJob(jobId, JobStatus.COMPLETED);
      }
    }

    return sendSuccess(res, {
      jobId: job.jobId,
      status: job.status,
      originalName: job.originalName,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      error: job.error || null,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/video/results/:jobId
 * Returns the full extracted scoreboard data for a completed job.
 */
async function getResults(req, res, next) {
  try {
    const { jobId } = req.params;
    const job = getJob(jobId);

    if (!job) {
      return sendNotFound(res, `No job found with id: ${jobId}`);
    }

    if (job.status !== JobStatus.COMPLETED) {
      return sendError(
        res,
        `Job is not yet complete. Current status: ${job.status}`,
        409
      );
    }

    const result = getJsonResult(jobId);
    if (!result) {
      return sendError(res, "Result file not found. Processing may have failed.", 500);
    }

    return sendSuccess(res, { jobId, data: result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/video/download/:jobId/json
 * Download the JSON output file.
 */
async function downloadJson(req, res, next) {
  try {
    const { jobId } = req.params;
    const job = getJob(jobId);

    if (!job || job.status !== JobStatus.COMPLETED) {
      return sendNotFound(res, "Results not available for this job.");
    }

    const jsonPath = path.join(job.outputDir, "scoreboard_data.json");
    if (!fs.existsSync(jsonPath)) {
      return sendNotFound(res, "JSON output file not found.");
    }

    res.setHeader("Content-Disposition", `attachment; filename="scoreboard_data_${jobId}.json"`);
    res.setHeader("Content-Type", "application/json");
    return res.sendFile(jsonPath);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/video/download/:jobId/csv
 * Download the CSV output file.
 */
async function downloadCsv(req, res, next) {
  try {
    const { jobId } = req.params;
    const job = getJob(jobId);

    if (!job || job.status !== JobStatus.COMPLETED) {
      return sendNotFound(res, "Results not available for this job.");
    }

    const csvPath = getCsvPath(jobId);
    if (!csvPath) {
      return sendNotFound(res, "CSV output file not found.");
    }

    res.setHeader("Content-Disposition", `attachment; filename="scoreboard_data_${jobId}.csv"`);
    res.setHeader("Content-Type", "text/csv");
    return res.sendFile(csvPath);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/video/processed/:jobId
 * Stream the processed (annotated) video.
 */
async function getProcessedVideo(req, res, next) {
  try {
    const { jobId } = req.params;
    const job = getJob(jobId);

    if (!job || job.status !== JobStatus.COMPLETED) {
      return sendNotFound(res, "Processed video not available for this job.");
    }

    const videoPath = getProcessedVideoPath(jobId);
    if (!videoPath) {
      return sendNotFound(res, "Processed video file not found.");
    }

    const stat = fs.statSync(videoPath);
    const range = req.headers.range;

    if (range) {
      // Support HTTP range requests for video seeking
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": "video/mp4",
      });

      fs.createReadStream(videoPath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        "Content-Length": stat.size,
        "Content-Type": "video/mp4",
      });
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadVideo,
  processVideo,
  getStatus,
  getResults,
  downloadJson,
  downloadCsv,
  getProcessedVideo,
};
