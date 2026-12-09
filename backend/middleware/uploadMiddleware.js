import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import {
  assertStorageConfigured,
  storageConfig,
} from "../config/storage.js";

const ensureUploadDirExists = () => {
  if (!fs.existsSync(storageConfig.localUploadDir)) {
    fs.mkdirSync(storageConfig.localUploadDir, { recursive: true });
  }
};

const diskStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    try {
      assertStorageConfigured();
      ensureUploadDirExists();
      cb(null, storageConfig.localUploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = storageConfig.allowedExtensions.includes(ext) ? ext : ".jpg";
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
    cb(null, `complaint-${uniqueSuffix}${safeExt}`);
  },
});

const imageFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isValidMime = storageConfig.allowedMimeTypes.includes(file.mimetype);
  const isValidExt = storageConfig.allowedExtensions.includes(ext);

  if (!isValidMime || !isValidExt) {
    const error = new Error(
      "Invalid image file type. Only JPEG, PNG, and WebP images are allowed."
    );
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

const upload = multer({
  storage: diskStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: storageConfig.maxFileSizeBytes,
    files: 1,
  },
});

/**
 * Accepts optional single file under field name "image" for multipart/form-data
 * requests, and passes through application/json requests seamlessly.
 */
export const uploadComplaintImage = (req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.includes("multipart/form-data")) {
    return next();
  }

  try {
    assertStorageConfigured();
  } catch (error) {
    error.statusCode = 500;
    return next(error);
  }

  return upload.single("image")(req, res, next);
};

export const removeUploadedFileQuietly = (file) => {
  if (file?.path) {
    fs.unlink(file.path, () => {});
  }
};
