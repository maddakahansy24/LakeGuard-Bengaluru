import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const maxImageSizeMb = Number(process.env.MAX_IMAGE_SIZE_MB) || 5;

/**
 * Storage configuration for complaint images.
 *
 * Deployment Note (Local Storage):
 * When STORAGE_PROVIDER=local, Multer writes files to backend/uploads/.
 * Cloud platforms with ephemeral filesystems (e.g., Render, Railway, Heroku,
 * serverless hosts) do not persist local disk files across restarts/deploys.
 * To switch to cloud object storage later (e.g., Cloudinary or AWS S3),
 * set STORAGE_PROVIDER and implement the corresponding upload adapter here.
 */
export const storageConfig = {
  provider: (process.env.STORAGE_PROVIDER || "local").toLowerCase(),
  localUploadDir: process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(__dirname, "..", "uploads"),
  publicBasePath: "/uploads",
  maxFileSizeBytes: maxImageSizeMb * 1024 * 1024,
  maxImageSizeMb,
  allowedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
  allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
};

export const assertStorageConfigured = () => {
  if (storageConfig.provider !== "local") {
    throw new Error(
      `Storage provider "${storageConfig.provider}" is not configured. Set STORAGE_PROVIDER=local or implement a cloud storage adapter in config/storage.js.`
    );
  }
};

export const buildUploadedFileUrl = (file) => {
  assertStorageConfigured();
  if (!file?.filename) {
    return "";
  }
  return `${storageConfig.publicBasePath}/${file.filename}`;
};
