import { Router } from "express";
import {
  assignComplaint,
  createComplaint,
  getAllComplaints,
  getComplaintById,
  getMyComplaints,
  updateComplaintStatus,
} from "../controllers/complaintController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { uploadComplaintImage } from "../middleware/uploadMiddleware.js";

const router = Router();

// All complaint routes require authentication
router.use(protect);

router.post("/", uploadComplaintImage, createComplaint);
router.get("/my", getMyComplaints);
router.get("/", authorizeRoles("official", "admin"), getAllComplaints);
router.get("/:id", getComplaintById);
router.patch(
  "/:id/status",
  authorizeRoles("official", "admin"),
  updateComplaintStatus
);
router.patch("/:id/assign", authorizeRoles("admin"), assignComplaint);

export default router;
