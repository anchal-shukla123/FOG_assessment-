/**
 * videoService.js
 * Business logic for video upload handling and job management.
 * Jobs are kept in memory (Map) since no database is required.
 */

"use strict";

const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const config = require("../config/config");
const { ensureDir, fileExists } = require("../utils/fileUtils");

// In-memory job store  (jobId -> job object)
const jobStore = new Map();

/**
 * Job status values
 * @enum {string}
 */
const JobStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
};

/**
 * Create a new processing job for a video.
 * @param {string} videoPath - Absolute path to the uploaded video file.
 * @param {string} originalName - Original filename from the upload.
 * @returns {Object} The newly created job.
 */
function createJob(videoPath, originalName) {
  const jobId = uuidv4();
  const outputDir = path.join(config.outputDir, jobId);
  ensureDir(outputDir);

  const job = {
    jobId,
    status: JobStatus.PENDING,
    videoPath,
    originalName,
    outputDir,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    result: null,
    error: null,
  };

  jobStore.set(jobId, job);
  return job;
}

/**
 * Retrieve a job by ID.
 * @param {string} jobId
 * @returns {Object|null}
 */
function getJob(jobId) {
  return jobStore.get(jobId) || null;
}

/**
 * Update a job's status and optionally its result/error.
 * @param {string} jobId
 * @param {string} status
 * @param {Object} [extra={}]
 */
function updateJob(jobId, status, extra = {}) {
  const job = jobStore.get(jobId);
  if (!job) return;
  Object.assign(job, { status, updatedAt: new Date().toISOString(), ...extra });
  jobStore.set(jobId, job);
}

/**
 * Get the path to the output JSON file for a given job.
 * @param {string} jobId
 * @returns {string|null}
 */
function getJobJsonPath(jobId) {
  const job = getJob(jobId);
  if (!job) return null;
  const p = path.join(job.outputDir, "scoreboard_data.json");
  return fileExists(p) ? p : null;
}

/**
 * Get the path to the output CSV file for a given job.
 * @param {string} jobId
 * @returns {string|null}
 */
function getJobCsvPath(jobId) {
  const job = getJob(jobId);
  if (!job) return null;
  const p = path.join(job.outputDir, "scoreboard_data.csv");
  return fileExists(p) ? p : null;
}

/**
 * Get the path to the processed video for a given job.
 * @param {string} jobId
 * @returns {string|null}
 */
function getJobProcessedVideoPath(jobId) {
  const job = getJob(jobId);
  if (!job) return null;
  const p = path.join(job.outputDir, "detected_scoreboard.mp4");
  return fileExists(p) ? p : null;
}

module.exports = {
  JobStatus,
  createJob,
  getJob,
  updateJob,
  getJobJsonPath,
  getJobCsvPath,
  getJobProcessedVideoPath,
};
