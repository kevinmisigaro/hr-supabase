import { z } from "zod";

const phoneRegex = /^(\+?1?\s*)?(\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}$/;

export const profileUpdateSchema = z.object({
  phone: z
    .string()
    .regex(phoneRegex, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .min(10, "Address must be at least 10 characters")
    .max(500, "Address must be less than 500 characters")
    .optional()
    .or(z.literal("")),
  emergency_contact: z
    .string()
    .min(5, "Emergency contact must be at least 5 characters")
    .max(200, "Emergency contact must be less than 200 characters")
    .optional()
    .or(z.literal("")),
});

export const employeeCreateSchema = z.object({
  first_name: z
    .string()
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must be less than 50 characters"),
  last_name: z
    .string()
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must be less than 50 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .regex(phoneRegex, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
  date_of_birth: z
    .string()
    .optional()
    .refine(
      (date) => {
        if (!date) return true;
        const dob = new Date(date);
        const today = new Date();
        const age = today.getFullYear() - dob.getFullYear();
        return age >= 18;
      },
      { message: "Employee must be at least 18 years old" }
    ),
  joining_date: z.string().min(1, "Joining date is required"),
  designation: z
    .string()
    .min(2, "Designation must be at least 2 characters")
    .max(100, "Designation must be less than 100 characters"),
  department_id: z.coerce.number().optional(),
  manager_id: z.coerce.number().optional(),
  salary: z.coerce
    .number()
    .positive("Salary must be a positive number")
    .optional(),
  address: z
    .string()
    .max(500, "Address must be less than 500 characters")
    .optional()
    .or(z.literal("")),
  emergency_contact: z
    .string()
    .max(200, "Emergency contact must be less than 200 characters")
    .optional()
    .or(z.literal("")),
});

export const employeeUpdateSchema = employeeCreateSchema.partial().extend({
  is_active: z.boolean().optional(),
});

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>;
export type EmployeeCreateFormData = z.infer<typeof employeeCreateSchema>;
export type EmployeeUpdateFormData = z.infer<typeof employeeUpdateSchema>;
