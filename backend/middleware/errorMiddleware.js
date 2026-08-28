/**
 * errorMiddleware.js
 * Global Express error handler.
 * Must be registered AFTER all routes with app.use().
 */

"use strict";

/**
 * Handles Multer errors specifically (file size, unexpected field, etc.)
 */
function multerErrorHandler(err, req, res, next) {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      message: `File too large. Maximum allowed size is ${
        require("../config/config").maxFileSizeMb
      } MB.`,
    });
  }
  if (err && err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      success: false,
      message: "Unexpected file field. Use the field name 'video'.",
    });
  }
  next(err);
}

/**
 * Generic error handler – catches any unhandled errors from routes.
 */
function globalErrorHandler(err, req, res, next) {
  console.error("[ErrorMiddleware]", err.stack || err.message || err);

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === "production"
      ? "An internal server error occurred."
      : err.message || "An internal server error occurred.";

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { multerErrorHandler, globalErrorHandler };
