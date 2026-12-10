import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendError } from "../utils/apiResponse.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, 401, "Unauthorized access: no token provided");
    }

    const token = authHeader.split(" ")[1]?.trim();
    if (!token) {
      return sendError(res, 401, "Unauthorized access: invalid token format");
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return sendError(res, 500, "Server authentication configuration error");
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return sendError(res, 401, "Unauthorized access: user no longer exists");
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return sendError(res, 401, "Unauthorized access: token has expired");
    }
    return sendError(res, 401, "Unauthorized access: invalid token");
  }
};
