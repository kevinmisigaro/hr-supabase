import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { EmployeeForm } from "@/components/employee/employee-form";
import { Button } from "@/components/ui/button";

interface EditEmployeePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEmployeePage({
  params,
}: EditEmployeePageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    redirect("/management/dashboard");
  }

  // Get employee data
  const { data: employee } = await supabase
    .from("employees")
    .select("*")
    .eq("id", parseInt(id))
    .single();

  if (!employee) {
    notFound();
  }

  // Get departments
  const { data: departments } = await supabase
    .from("departments")
    .select("*")
    .order("name");

  // Get employees (for manager selection)
  const { data: employees } = await supabase
    .from("employees")
    .select("*")
    .eq("is_active", true)
    .order("first_name");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/management/employees/${id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Employee</h1>
          <p className="text-muted-foreground">
            Update information for {employee.first_name} {employee.last_name}
          </p>
        </div>
      </div>

      <div className="max-w-2xl">
        <EmployeeForm
          departments={departments || []}
          employees={employees || []}
          employee={employee}
          mode="edit"
        />
      </div>
    </div>
  );
}
