/**
 * outputService.js
 * Handles reading and serving pipeline output files (JSON, CSV, video).
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { readJsonFile, fileExists } = require("../utils/fileUtils");
const { getJobJsonPath, getJobCsvPath, getJobProcessedVideoPath } = require("./videoService");

/**
 * Read and return the parsed JSON result for a job.
 * @param {string} jobId
 * @returns {Object|null}
 */
function getJsonResult(jobId) {
  const jsonPath = getJobJsonPath(jobId);
  if (!jsonPath) return null;
  return readJsonFile(jsonPath);
}

/**
 * Get the absolute path to the CSV file for a job.
 * @param {string} jobId
 * @returns {string|null}
 */
function getCsvPath(jobId) {
  return getJobCsvPath(jobId);
}

/**
 * Get the absolute path to the processed video for a job.
 * @param {string} jobId
 * @returns {string|null}
 */
function getProcessedVideoPath(jobId) {
  return getJobProcessedVideoPath(jobId);
}

/**
 * Read the CSV file as a raw string.
 * @param {string} jobId
 * @returns {string|null}
 */
function getCsvContent(jobId) {
  const csvPath = getCsvPath(jobId);
  if (!csvPath) return null;
  try {
    return fs.readFileSync(csvPath, "utf-8");
  } catch {
    return null;
  }
}

module.exports = {
  getJsonResult,
  getCsvPath,
  getProcessedVideoPath,
  getCsvContent,
};
