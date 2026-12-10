import mongoose from "mongoose";

export const COMPLAINT_CATEGORIES = [
  "Plastic and solid waste",
  "Sewage discharge",
  "Water contamination",
  "Dead fish or aquatic life",
  "Illegal dumping",
  "Other environmental concerns",
];

export const COMPLAINT_STATUSES = ["Pending", "In Progress", "Resolved"];

const complaintSchema = new mongoose.Schema(
  {
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Citizen reference is required"],
    },
    lakeName: {
      type: String,
      required: [true, "Lake name is required"],
      trim: true,
      minlength: [2, "Lake name must be at least 2 characters long"],
      maxlength: [150, "Lake name cannot exceed 150 characters"],
    },
    category: {
      type: String,
      required: [true, "Complaint category is required"],
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: `Category must be one of: ${COMPLAINT_CATEGORIES.join(", ")}`,
      },
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters long"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      minlength: [2, "Location must be at least 2 characters long"],
      maxlength: [250, "Location cannot exceed 250 characters"],
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: COMPLAINT_STATUSES,
        message: `Status must be one of: ${COMPLAINT_STATUSES.join(", ")}`,
      },
      default: "Pending",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Remarks cannot exceed 1000 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

complaintSchema.index({ citizen: 1, createdAt: -1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ assignedTo: 1 });
complaintSchema.index({ lakeName: 1 });

const Complaint = mongoose.model("Complaint", complaintSchema);

export default Complaint;
