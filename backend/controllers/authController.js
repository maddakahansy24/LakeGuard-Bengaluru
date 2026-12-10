import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";

const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new citizen account (public registration is strictly citizen-only)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return sendError(
        res,
        400,
        "Name is required and must be at least 2 characters long"
      );
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return sendError(res, 400, "Valid email address is required");
    }

    if (!password || typeof password !== "string" || password.length < 6) {
      return sendError(
        res,
        400,
        "Password is required and must be at least 6 characters long"
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return sendError(res, 409, "An account with this email already exists");
    }

    // Security: Always assign 'citizen' role for public registration; ignore any req.body.role
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "citizen",
    });

    const token = generateToken(user);

    return sendSuccess(res, 201, "Citizen registered successfully", {
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || typeof email !== "string" || !password || typeof password !== "string") {
      return sendError(res, 400, "Email and password are required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return sendError(res, 401, "Invalid email or password");
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, "Invalid email or password");
    }

    const token = generateToken(user);

    return sendSuccess(res, 200, "Login successful", {
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get currently authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  return sendSuccess(res, 200, "User profile fetched successfully", {
    user: formatUserPayload(req.user),
  });
};
