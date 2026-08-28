/**
 * fileUtils.js
 * File system utilities used across the backend.
 */

"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Ensure a directory exists; create it recursively if not.
 * @param {string} dirPath
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Delete a file if it exists. Silently ignores missing files.
 * @param {string} filePath
 */
function safeDelete(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error(`[fileUtils] Could not delete ${filePath}: ${err.message}`);
  }
}

/**
 * Read a JSON file and parse it.
 * @param {string} filePath
 * @returns {Object|null}
 */
function readJsonFile(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[fileUtils] Could not read JSON ${filePath}: ${err.message}`);
    return null;
  }
}

/**
 * Check if a file exists.
 * @param {string} filePath
 * @returns {boolean}
 */
function fileExists(filePath) {
  return fs.existsSync(filePath);
}

/**
 * Get the file size in bytes.
 * @param {string} filePath
 * @returns {number}
 */
function fileSizeBytes(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

/**
 * Get the extension of a file in lowercase.
 * @param {string} filename
 * @returns {string}
 */
function getExtension(filename) {
  return path.extname(filename).toLowerCase();
}

module.exports = {
  ensureDir,
  safeDelete,
  readJsonFile,
  fileExists,
  fileSizeBytes,
  getExtension,
};
