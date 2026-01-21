"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import {
  employeeCreateSchema,
  type EmployeeCreateFormData,
} from "@/lib/validations/employee.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Department, Employee } from "@/lib/types/database.types";

interface EmployeeFormProps {
  departments: Department[];
  employees: Employee[];
  employee?: Employee;
  mode: "create" | "edit";
}

export function EmployeeForm({
  departments,
  employees,
  employee,
  mode,
}: EmployeeFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [joiningDate, setJoiningDate] = useState<Date | undefined>(
    employee?.joining_date ? new Date(employee.joining_date) : undefined
  );
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(
    employee?.date_of_birth ? new Date(employee.date_of_birth) : undefined
  );
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<EmployeeCreateFormData>({
    resolver: zodResolver(employeeCreateSchema),
    defaultValues: employee
      ? {
          first_name: employee.first_name,
          last_name: employee.last_name,
          email: employee.email,
          phone: employee.phone || "",
          date_of_birth: employee.date_of_birth || "",
          joining_date: employee.joining_date,
          designation: employee.designation,
          department_id: employee.department_id || undefined,
          manager_id: employee.manager_id || undefined,
          salary: employee.salary || undefined,
          address: employee.address || "",
          emergency_contact: employee.emergency_contact || "",
        }
      : {
          joining_date: format(new Date(), "yyyy-MM-dd"),
        },
  });

  const generateEmployeeCode = async () => {
    const { data, error } = await supabase.rpc("generate_employee_code");
    if (error) {
      // Fallback - generate code manually
      const { data: lastEmployee } = await supabase
        .from("employees")
        .select("employee_code")
        .order("id", { ascending: false })
        .limit(1)
        .single();

      if (lastEmployee) {
        const num = parseInt(lastEmployee.employee_code.replace("EMP", "")) + 1;
        return `EMP${num.toString().padStart(4, "0")}`;
      }
      return "EMP0001";
    }
    return data;
  };

  const onSubmit = async (data: EmployeeCreateFormData) => {
    setIsLoading(true);

    try {
      if (mode === "create") {
        // Generate employee code
        const employeeCode = await generateEmployeeCode();

        // Create employee
        const { error } = await supabase.from("employees").insert({
          employee_code: employeeCode,
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          phone: data.phone || null,
          date_of_birth: data.date_of_birth || null,
          joining_date: data.joining_date,
          designation: data.designation,
          department_id: data.department_id || null,
          manager_id: data.manager_id || null,
          salary: data.salary || null,
          address: data.address || null,
          emergency_contact: data.emergency_contact || null,
        });

        if (error) {
          if (error.code === "23505") {
            toast.error("An employee with this email already exists");
          } else {
            toast.error(error.message);
          }
          return;
        }

        toast.success("Employee created successfully");
      } else if (employee) {
        // Update employee
        const { error } = await supabase
          .from("employees")
          .update({
            first_name: data.first_name,
            last_name: data.last_name,
            email: data.email,
            phone: data.phone || null,
            date_of_birth: data.date_of_birth || null,
            joining_date: data.joining_date,
            designation: data.designation,
            department_id: data.department_id || null,
            manager_id: data.manager_id || null,
            salary: data.salary || null,
            address: data.address || null,
            emergency_contact: data.emergency_contact || null,
          })
          .eq("id", employee.id);

        if (error) {
          toast.error(error.message);
          return;
        }

        toast.success("Employee updated successfully");
      }

      router.push("/management/employees");
      router.refresh();
    } catch (error) {
      toast.error(
        mode === "create"
          ? "Failed to create employee"
          : "Failed to update employee"
      );
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === "create" ? "Add New Employee" : "Edit Employee"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Enter the details for the new employee"
            : "Update employee information"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {/* Personal Information */}
          <div>
            <h3 className="text-lg font-medium mb-4">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  {...register("first_name")}
                  disabled={isLoading}
                />
                {errors.first_name && (
                  <p className="text-sm text-red-500">
                    {errors.first_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  {...register("last_name")}
                  disabled={isLoading}
                />
                {errors.last_name && (
                  <p className="text-sm text-red-500">
                    {errors.last_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  {...register("email")}
                  disabled={isLoading}
                />
                {errors.email && (
                  <p className="text-sm text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  {...register("phone")}
                  disabled={isLoading}
                />
                {errors.phone && (
                  <p className="text-sm text-red-500">{errors.phone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Date of Birth</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !dateOfBirth && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateOfBirth ? format(dateOfBirth, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateOfBirth}
                      onSelect={(date) => {
                        setDateOfBirth(date);
                        if (date) {
                          setValue("date_of_birth", format(date, "yyyy-MM-dd"));
                        }
                      }}
                      disabled={(date) => date > new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {errors.date_of_birth && (
                  <p className="text-sm text-red-500">
                    {errors.date_of_birth.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Job Information */}
          <div>
            <h3 className="text-lg font-medium mb-4">Job Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="designation">Designation *</Label>
                <Input
                  id="designation"
                  {...register("designation")}
                  disabled={isLoading}
                />
                {errors.designation && (
                  <p className="text-sm text-red-500">
                    {errors.designation.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Department</Label>
                <Select
                  defaultValue={employee?.department_id?.toString()}
                  onValueChange={(value) =>
                    setValue("department_id", parseInt(value))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id.toString()}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Manager</Label>
                <Select
                  defaultValue={employee?.manager_id?.toString()}
                  onValueChange={(value) =>
                    setValue("manager_id", parseInt(value))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select manager" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees
                      .filter((e) => e.id !== employee?.id)
                      .map((emp) => (
                        <SelectItem key={emp.id} value={emp.id.toString()}>
                          {emp.first_name} {emp.last_name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Joining Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !joiningDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {joiningDate ? format(joiningDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={joiningDate}
                      onSelect={(date) => {
                        setJoiningDate(date);
                        if (date) {
                          setValue("joining_date", format(date, "yyyy-MM-dd"));
                        }
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {errors.joining_date && (
                  <p className="text-sm text-red-500">
                    {errors.joining_date.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="salary">Salary</Label>
                <Input
                  id="salary"
                  type="number"
                  step="0.01"
                  {...register("salary")}
                  disabled={isLoading}
                />
                {errors.salary && (
                  <p className="text-sm text-red-500">{errors.salary.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-medium mb-4">Contact Information</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  rows={3}
                  {...register("address")}
                  disabled={isLoading}
                />
                {errors.address && (
                  <p className="text-sm text-red-500">{errors.address.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="emergency_contact">Emergency Contact</Label>
                <Input
                  id="emergency_contact"
                  placeholder="Name - Phone Number"
                  {...register("emergency_contact")}
                  disabled={isLoading}
                />
                {errors.emergency_contact && (
                  <p className="text-sm text-red-500">
                    {errors.emergency_contact.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Create Employee" : "Save Changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
