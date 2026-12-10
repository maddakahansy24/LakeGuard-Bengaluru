import Complaint, {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from "../models/Complaint.js";
import User from "../models/User.js";
import { buildUploadedFileUrl, storageConfig } from "../config/storage.js";
import { uploadImageToCloudinary, deleteImageFromCloudinary } from "../utils/cloudinary.js";
import { removeUploadedFileQuietly } from "../middleware/uploadMiddleware.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import {
  escapeRegex,
  isValidImageUrl,
  isValidObjectId,
} from "../utils/validators.js";

const populateComplaint = (query) =>
  query
    .populate("citizen", "name email role")
    .populate("assignedTo", "name email role");

/**
 * @desc    Submit a new pollution complaint
 * @route   POST /api/complaints
 * @access  Private (Citizen / Authenticated user)
 */
export const createComplaint = async (req, res, next) => {
  let cloudinaryPublicId;
  const rejectWithCleanup = (statusCode, message) => {
    if (req.file) removeUploadedFileQuietly(req.file);
    return sendError(res, statusCode, message);
  };

  try {
    const { lakeName, category, description, location, imageUrl } = req.body ?? {};

    if (!lakeName || typeof lakeName !== "string" || lakeName.trim().length < 2) {
      return rejectWithCleanup(400, "Lake name is required (min 2 characters)");
    }

    if (!category || !COMPLAINT_CATEGORIES.includes(category)) {
      return rejectWithCleanup(
        400,
        `Valid category is required (${COMPLAINT_CATEGORIES.join(", ")})`
      );
    }

    if (
      !description ||
      typeof description !== "string" ||
      description.trim().length < 10
    ) {
      return rejectWithCleanup(
        400,
        "Description is required (min 10 characters)"
      );
    }

    if (!location || typeof location !== "string" || location.trim().length < 2) {
      return rejectWithCleanup(400, "Location is required (min 2 characters)");
    }

    let resolvedImageUrl = "";
    if (req.file) {
      if (storageConfig.provider === "cloudinary") {
        const uploaded = await uploadImageToCloudinary(req.file);
        resolvedImageUrl = uploaded.url;
        cloudinaryPublicId = uploaded.publicId;
      } else {
        resolvedImageUrl = buildUploadedFileUrl(req.file);
      }
    } else if (typeof imageUrl === "string" && imageUrl.trim()) {
      if (!isValidImageUrl(imageUrl)) {
        return rejectWithCleanup(
          400,
          "imageUrl must be a valid http/https URL or /uploads/ path"
        );
      }
      resolvedImageUrl = imageUrl.trim();
    }

    const complaint = await Complaint.create({
      citizen: req.user._id,
      lakeName: lakeName.trim(),
      category,
      description: description.trim(),
      location: location.trim(),
      imageUrl: resolvedImageUrl,
      status: "Pending",
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));

    return sendSuccess(res, 201, "Complaint submitted successfully", {
      complaint: populated,
    });
  } catch (error) {
    if (req.file) removeUploadedFileQuietly(req.file);
    if (cloudinaryPublicId) {
      try { await deleteImageFromCloudinary(cloudinaryPublicId); } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError.message);
      }
    }
    return next(error);
  }
};

/**
 * @desc    Get complaints submitted by the currently authenticated citizen
 * @route   GET /api/complaints/my
 * @access  Private
 */
export const getMyComplaints = async (req, res, next) => {
  try {
    const filter = { citizen: req.user._id };

    if (req.query.status) {
      if (!COMPLAINT_STATUSES.includes(req.query.status)) {
        return sendError(res, 400, "Invalid status filter");
      }
      filter.status = req.query.status;
    }

    const complaints = await populateComplaint(
      Complaint.find(filter).sort({ createdAt: -1 })
    );

    return sendSuccess(res, 200, "Your complaints fetched successfully", {
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get complaints for officials and admins (with optional filters)
 * @route   GET /api/complaints
 * @access  Private (Official, Admin)
 */
export const getAllComplaints = async (req, res, next) => {
  try {
    const filter = {};
    const { status, category, lakeName, assignedToMe, assignedTo } = req.query;

    if (status) {
      if (!COMPLAINT_STATUSES.includes(status)) {
        return sendError(res, 400, "Invalid status filter");
      }
      filter.status = status;
    }

    if (category) {
      if (!COMPLAINT_CATEGORIES.includes(category)) {
        return sendError(res, 400, "Invalid category filter");
      }
      filter.category = category;
    }

    if (lakeName && typeof lakeName === "string" && lakeName.trim()) {
      filter.lakeName = { $regex: escapeRegex(lakeName.trim()), $options: "i" };
    }

    if (req.user.role === "official") {
      if (assignedToMe === "true") {
        filter.assignedTo = req.user._id;
      } else {
        filter.$or = [{ assignedTo: req.user._id }, { assignedTo: null }];
      }
    } else if (assignedTo) {
      if (assignedTo === "unassigned") {
        filter.assignedTo = null;
      } else if (isValidObjectId(assignedTo)) {
        filter.assignedTo = assignedTo;
      } else {
        return sendError(res, 400, "Invalid assignedTo user ID filter");
      }
    }

    const complaints = await populateComplaint(
      Complaint.find(filter).sort({ createdAt: -1 })
    );

    return sendSuccess(res, 200, "Complaints fetched successfully", {
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get single complaint by ID
 * @route   GET /api/complaints/:id
 * @access  Private (Owner citizen, Official, Admin)
 */
export const getComplaintById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, "Invalid complaint ID");
    }

    const complaint = await populateComplaint(Complaint.findById(id));
    if (!complaint) {
      return sendError(res, 404, "Complaint not found");
    }

    if (
      req.user.role === "citizen" &&
      complaint.citizen?._id?.toString() !== req.user._id.toString()
    ) {
      return sendError(
        res,
        403,
        "Forbidden: you can only view your own complaints"
      );
    }

    return sendSuccess(res, 200, "Complaint fetched successfully", {
      complaint,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update complaint resolution status and remarks
 * @route   PATCH /api/complaints/:id/status
 * @access  Private (Official, Admin)
 */
export const updateComplaintStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, "Invalid complaint ID");
    }

    const { status, remarks } = req.body ?? {};
    if (!status || !COMPLAINT_STATUSES.includes(status)) {
      return sendError(
        res,
        400,
        `Valid status is required (${COMPLAINT_STATUSES.join(", ")})`
      );
    }

    if (remarks !== undefined && typeof remarks !== "string") {
      return sendError(res, 400, "Remarks must be a string");
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return sendError(res, 404, "Complaint not found");
    }

    if (
      req.user.role === "official" &&
      complaint.assignedTo &&
      complaint.assignedTo.toString() !== req.user._id.toString()
    ) {
      return sendError(
        res,
        403,
        "Forbidden: this complaint is assigned to another official"
      );
    }

    complaint.status = status;
    if (typeof remarks === "string") {
      complaint.remarks = remarks.trim();
    }

    await complaint.save();

    const populated = await populateComplaint(Complaint.findById(complaint._id));

    return sendSuccess(res, 200, "Complaint status updated successfully", {
      complaint: populated,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Assign a complaint to an official
 * @route   PATCH /api/complaints/:id/assign
 * @access  Private (Admin)
 */
export const assignComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendError(res, 400, "Invalid complaint ID");
    }

    const officialId = req.body?.assignedTo || req.body?.officialId;
    if (!officialId || !isValidObjectId(officialId)) {
      return sendError(res, 400, "Valid official user ID (assignedTo) is required");
    }

    const [complaint, official] = await Promise.all([
      Complaint.findById(id),
      User.findById(officialId),
    ]);

    if (!complaint) {
      return sendError(res, 404, "Complaint not found");
    }

    if (!official) {
      return sendError(res, 404, "Official user not found");
    }

    if (official.role !== "official") {
      return sendError(
        res,
        400,
        "Complaints can only be assigned to users with the official role"
      );
    }

    complaint.assignedTo = official._id;
    await complaint.save();

    const populated = await populateComplaint(Complaint.findById(complaint._id));

    return sendSuccess(res, 200, "Complaint assigned successfully", {
      complaint: populated,
    });
  } catch (error) {
    return next(error);
  }
};
