import mongoose from "mongoose";
import User, { USER_ROLES } from "../models/User.js";
import Complaint, {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from "../models/Complaint.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";

/**
 * @desc    Get overall platform statistics for Admin dashboard
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
export const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalComplaints,
      unassignedComplaints,
      statusAggregation,
      categoryAggregation,
      lakeAggregation,
      totalUsers,
      roleAggregation,
      recentComplaints,
    ] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ assignedTo: null }),
      Complaint.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $group: { _id: "$lakeName", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 10 },
      ]),
      User.countDocuments(),
      User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      Complaint.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("citizen", "name email")
        .populate("assignedTo", "name email"),
    ]);

    const complaintsByStatus = Object.fromEntries(
      COMPLAINT_STATUSES.map((status) => [status, 0])
    );
    for (const item of statusAggregation) {
      if (item._id in complaintsByStatus) {
        complaintsByStatus[item._id] = item.count;
      }
    }

    const complaintsByCategory = Object.fromEntries(
      COMPLAINT_CATEGORIES.map((category) => [category, 0])
    );
    for (const item of categoryAggregation) {
      if (item._id in complaintsByCategory) {
        complaintsByCategory[item._id] = item.count;
      }
    }

    const usersByRole = Object.fromEntries(
      USER_ROLES.map((role) => [role, 0])
    );
    for (const item of roleAggregation) {
      if (item._id in usersByRole) {
        usersByRole[item._id] = item.count;
      }
    }

    const complaintsByLake = lakeAggregation.map((item) => ({
      lakeName: item._id,
      count: item.count,
    }));

    return sendSuccess(res, 200, "Admin statistics fetched successfully", {
      totalComplaints,
      unassignedComplaints,
      complaintsByStatus,
      complaintsByCategory,
      complaintsByLake,
      totalUsers,
      usersByRole,
      recentComplaints,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    List users for administration
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    const { role, search } = req.query;

    if (role) {
      if (!USER_ROLES.includes(role)) {
        return sendError(
          res,
          400,
          `Invalid role filter. Allowed: ${USER_ROLES.join(", ")}`
        );
      }
      filter.role = role;
    }

    if (search && typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = { $regex: escaped, $options: "i" };
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Users fetched successfully", {
      count: users.length,
      users,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a user's role
 * @route   PATCH /api/admin/users/:id/role
 * @access  Private (Admin)
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 400, "Invalid user ID");
    }

    const { role } = req.body ?? {};
    if (!role || !USER_ROLES.includes(role)) {
      return sendError(
        res,
        400,
        `Valid role is required (${USER_ROLES.join(", ")})`
      );
    }

    if (req.user._id.toString() === id && role !== "admin") {
      return sendError(
        res,
        400,
        "Administrators cannot demote their own account"
      );
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      return sendError(res, 404, "User not found");
    }

    user.role = role;
    await user.save();

    return sendSuccess(res, 200, "User role updated successfully", {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};
