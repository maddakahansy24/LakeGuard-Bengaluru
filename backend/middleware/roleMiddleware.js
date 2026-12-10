import { sendError } from "../utils/apiResponse.js";

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, "Unauthorized access");
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        "Forbidden: you do not have permission to perform this action"
      );
    }

    return next();
  };
};
