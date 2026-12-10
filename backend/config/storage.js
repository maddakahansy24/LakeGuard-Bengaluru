import path from "path";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const maxImageSizeMb = Number(process.env.MAX_IMAGE_SIZE_MB) || 5;
export const storageConfig = {
  provider: (process.env.STORAGE_PROVIDER || "local").toLowerCase(),
  localUploadDir: process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.resolve(__dirname, "..", "uploads"),
  publicBasePath: "/uploads",
  maxFileSizeBytes: maxImageSizeMb * 1024 * 1024,
  maxImageSizeMb,
  allowedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
  allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
};
export const assertStorageConfigured = () => {
  if (!["local", "cloudinary"].includes(storageConfig.provider)) throw new Error(`Unsupported storage provider "${storageConfig.provider}". Use "local" or "cloudinary".`);
  if (storageConfig.provider === "cloudinary") {
    const missing = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].filter((key) => !process.env[key]?.trim());
    if (missing.length) throw new Error(`Cloudinary configuration is missing: ${missing.join(", ")}`);
  }
};
export const buildUploadedFileUrl = (file) => {
  if (storageConfig.provider !== "local") throw new Error("buildUploadedFileUrl is only available with local storage.");
  return file?.filename ? `${storageConfig.publicBasePath}/${file.filename}` : "";
};
