import crypto from "crypto";

const cloudinaryConfig = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not configured.");
  }
  return { cloudName, apiKey, apiSecret };
};

const signParameters = (parameters, apiSecret) => {
  const payload = Object.keys(parameters)
    .sort()
    .map((key) => `${key}=${parameters[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(payload + apiSecret).digest("hex");
};

export const uploadImageToCloudinary = async (file) => {
  if (!file?.buffer) throw new Error("Image buffer is missing.");
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { folder: "lakeguard/complaints", timestamp };
  const signature = signParameters(parameters, apiSecret);

  const form = new FormData();
  form.append("file", new Blob([file.buffer], { type: file.mimetype }), file.originalname || "complaint-image");
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", parameters.folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: form }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error(result.error?.message || "Cloudinary image upload failed.");
  }

  return { url: result.secure_url, publicId: result.public_id };
};

export const deleteImageFromCloudinary = async (publicId) => {
  if (!publicId) return;
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const parameters = { public_id: publicId, timestamp };
  const signature = signParameters(parameters, apiSecret);

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
    { method: "POST", body: form }
  );
  if (!response.ok) {
    throw new Error("Cloudinary image cleanup failed.");
  }
};
