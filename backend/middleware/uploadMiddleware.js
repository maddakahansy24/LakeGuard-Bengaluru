import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { assertStorageConfigured, storageConfig } from "../config/storage.js";

const ensureUploadDirExists = () => {
  if (!fs.existsSync(storageConfig.localUploadDir)) fs.mkdirSync(storageConfig.localUploadDir, { recursive: true });
};
const diskStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    try { ensureUploadDirExists(); cb(null, storageConfig.localUploadDir); } catch (error) { cb(error); }
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = storageConfig.allowedExtensions.includes(ext) ? ext : ".jpg";
    cb(null, `complaint-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`);
  },
});
const imageFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!storageConfig.allowedMimeTypes.includes(file.mimetype) || !storageConfig.allowedExtensions.includes(ext)) {
    const error = new Error("Invalid image file type. Only JPEG, PNG, and WebP images are allowed.");
    error.statusCode = 400;
    return cb(error, false);
  }
  return cb(null, true);
};
const upload = multer({
  storage: storageConfig.provider === "cloudinary" ? multer.memoryStorage() : diskStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: storageConfig.maxFileSizeBytes, files: 1 },
});
export const uploadComplaintImage = (req, res, next) => {
  if (!(req.headers["content-type"] || "").includes("multipart/form-data")) return next();
  try { assertStorageConfigured(); } catch (error) { error.statusCode = 500; return next(error); }
  return upload.single("image")(req, res, next);
};
export const removeUploadedFileQuietly = (file) => { if (file?.path) fs.unlink(file.path, () => {}); };
