/**
 * responseUtils.js
 * Standardized API response helpers.
 */

"use strict";

/**
 * Send a success response.
 * @param {import('express').Response} res
 * @param {Object} data
 * @param {number} [statusCode=200]
 */
function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    ...data,
  });
}

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {string} message
 * @param {number} [statusCode=500]
 * @param {Object} [extra={}]
 */
function sendError(res, message, statusCode = 500, extra = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    ...extra,
  });
}

/**
 * Send a 400 Bad Request response.
 * @param {import('express').Response} res
 * @param {string} message
 */
function sendBadRequest(res, message) {
  return sendError(res, message, 400);
}

/**
 * Send a 404 Not Found response.
 * @param {import('express').Response} res
 * @param {string} message
 */
function sendNotFound(res, message) {
  return sendError(res, message, 404);
}

module.exports = {
  sendSuccess,
  sendError,
  sendBadRequest,
  sendNotFound,
};
