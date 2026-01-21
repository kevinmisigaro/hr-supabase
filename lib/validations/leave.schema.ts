import { z } from "zod";

export const leaveRequestSchema = z
  .object({
    leave_type_id: z.coerce.number().min(1, "Please select a leave type"),
    start_date: z.string().min(1, "Start date is required"),
    end_date: z.string().min(1, "End date is required"),
    reason: z
      .string()
      .min(10, "Reason must be at least 10 characters")
      .max(500, "Reason must be less than 500 characters"),
  })
  .refine(
    (data) => {
      const start = new Date(data.start_date);
      const end = new Date(data.end_date);
      return end >= start;
    },
    {
      message: "End date must be on or after start date",
      path: ["end_date"],
    }
  )
  .refine(
    (data) => {
      const start = new Date(data.start_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return start >= today;
    },
    {
      message: "Start date cannot be in the past",
      path: ["start_date"],
    }
  );

export const leaveApprovalSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejection_reason: z.string().optional(),
}).refine(
  (data) => {
    if (data.status === "rejected") {
      return data.rejection_reason && data.rejection_reason.length >= 10;
    }
    return true;
  },
  {
    message: "Rejection reason must be at least 10 characters",
    path: ["rejection_reason"],
  }
);

export type LeaveRequestFormData = z.infer<typeof leaveRequestSchema>;
export type LeaveApprovalFormData = z.infer<typeof leaveApprovalSchema>;
