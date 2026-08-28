/**
 * scoreboardModel.js
 * Data model / schema definition for scoreboard detection results.
 * This project does NOT use a database. These are plain JavaScript
 * schema definitions used for validation and documentation purposes only.
 */

"use strict";

/**
 * Schema for a single scoreboard detection event (one timestamp).
 *
 * @typedef {Object} DetectionEntry
 * @property {number}       timestamp       - Start timestamp in seconds.
 * @property {number}       timestamp_end   - End timestamp in seconds.
 * @property {string|null}  score           - Runs/wickets e.g. "145/4".
 * @property {string|null}  overs           - Overs.balls e.g. "18.2".
 * @property {number|null}  wickets         - Integer 0-10.
 * @property {string|null}  run_rate        - Run rate e.g. "6.50".
 * @property {number}       confidence      - Aggregate confidence 0.0-1.0.
 * @property {number}       frame_count     - Number of agreeing frames.
 */
const detectionEntrySchema = {
  timestamp: { type: "number", required: true },
  timestamp_end: { type: "number", required: false },
  score: { type: "string", required: false, nullable: true },
  overs: { type: "string", required: false, nullable: true },
  wickets: { type: "number", required: false, nullable: true },
  run_rate: { type: "string", required: false, nullable: true },
  confidence: { type: "number", required: true, min: 0, max: 1 },
  frame_count: { type: "number", required: false },
};

/**
 * Schema for the complete pipeline result.
 *
 * @typedef {Object} PipelineResult
 * @property {boolean}        success
 * @property {VideoMeta}      video
 * @property {DetectionEntry[]} detections
 * @property {string}         processed_video_path
 * @property {string}         json_output_path
 * @property {string}         csv_output_path
 */
const pipelineResultSchema = {
  success: { type: "boolean", required: true },
  processing_time_seconds: { type: "number", required: false },
  video: {
    type: "object",
    required: true,
    properties: {
      filename: { type: "string" },
      duration: { type: "number" },
      fps: { type: "number" },
      width: { type: "number" },
      height: { type: "number" },
      total_frames: { type: "number" },
      codec: { type: "string" },
    },
  },
  detections: { type: "array", required: true, items: detectionEntrySchema },
  processed_video_path: { type: "string", required: false },
  json_output_path: { type: "string", required: false },
  csv_output_path: { type: "string", required: false },
};

/**
 * Simple in-memory schema validator.
 * @param {Object} data - Data to validate.
 * @param {Object} schema - Schema definition.
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validate(data, schema) {
  const errors = [];

  for (const [key, rules] of Object.entries(schema)) {
    const value = data[key];

    if (rules.required && (value === undefined || value === null)) {
      errors.push(`Missing required field: ${key}`);
      continue;
    }

    if (value !== undefined && value !== null) {
      if (rules.type === "number" && typeof value !== "number") {
        errors.push(`Field "${key}" must be a number.`);
      }
      if (rules.type === "string" && typeof value !== "string") {
        errors.push(`Field "${key}" must be a string.`);
      }
      if (rules.type === "boolean" && typeof value !== "boolean") {
        errors.push(`Field "${key}" must be a boolean.`);
      }
      if (rules.min !== undefined && value < rules.min) {
        errors.push(`Field "${key}" must be >= ${rules.min}.`);
      }
      if (rules.max !== undefined && value > rules.max) {
        errors.push(`Field "${key}" must be <= ${rules.max}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = {
  detectionEntrySchema,
  pipelineResultSchema,
  validate,
};
