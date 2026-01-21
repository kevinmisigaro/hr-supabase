import { z } from "zod";

export const checkInSchema = z.object({
  notes: z
    .string()
    .max(500, "Notes must be less than 500 characters")
    .optional()
    .or(z.literal("")),
});

export const checkOutSchema = z.object({
  notes: z
    .string()
    .max(500, "Notes must be less than 500 characters")
    .optional()
    .or(z.literal("")),
});

export type CheckInFormData = z.infer<typeof checkInSchema>;
export type CheckOutFormData = z.infer<typeof checkOutSchema>;
