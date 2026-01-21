import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EmployeeForm } from "@/components/employee/employee-form";

export default async function NewEmployeePage() {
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add New Employee</h1>
        <p className="text-muted-foreground">
          Create a new employee record in the system
        </p>
      </div>

      <div className="max-w-2xl">
        <EmployeeForm
          departments={departments || []}
          employees={employees || []}
          mode="create"
        />
      </div>
    </div>
  );
}
