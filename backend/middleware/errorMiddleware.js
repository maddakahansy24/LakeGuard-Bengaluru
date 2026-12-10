import multer from "multer";
import { storageConfig } from "../config/storage.js";
import { removeUploadedFileQuietly } from "./uploadMiddleware.js";
import { sendError } from "../utils/apiResponse.js";

export const notFoundHandler = (req, res) => {
  return sendError(
    res,
    404,
    `Route not found: ${req.method} ${req.originalUrl}`
  );
};

export const errorHandler = (err, req, res, _next) => {
  // Prevent orphan uploaded files if request processing fails
  if (req.file) {
    removeUploadedFileQuietly(req.file);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(
        res,
        400,
        `Uploaded image exceeds the maximum size of ${storageConfig.maxImageSizeMb} MB`
      );
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return sendError(
        res,
        400,
        "Unexpected upload field. Use the 'image' field for complaint photos"
      );
    }
    return sendError(res, 400, err.message || "File upload error");
  }

  if (err instanceof SyntaxError && err.type === "entity.parse.failed") {
    return sendError(res, 400, "Invalid JSON payload in request body");
  }

  if (err.message === "Not allowed by CORS") {
    return sendError(res, 403, "Origin not allowed by CORS policy");
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((item) => item.message);
    return sendError(res, 400, messages.join(", "));
  }

  if (err.name === "CastError") {
    return sendError(res, 400, `Invalid ${err.path || "identifier"} format`);
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "field";
    return sendError(
      res,
      409,
      `An account or record with this ${duplicateField} already exists`
    );
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return sendError(res, 401, "Unauthorized access: invalid or expired token");
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message || "Internal server error";

  if (statusCode === 500 && process.env.NODE_ENV !== "test") {
    console.error("Unhandled server error:", err);
  }

  return sendError(res, statusCode, message);
};
