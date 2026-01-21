import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileView } from "@/components/employee/profile-view";
import { Card, CardContent } from "@/components/ui/card";

export default async function ProfilePage() {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get employee data with relations
  const { data: employee } = await supabase
    .from("employees")
    .select("*, department:departments(*), manager:employees!employees_manager_id_fkey(*)")
    .eq("user_id", user.id)
    .single();

  if (!employee) {
    return (
      <div className="flex items-center justify-center h-full">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Your employee profile has not been set up yet. Please contact your
              administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-muted-foreground">
          View and manage your personal information
        </p>
      </div>

      <ProfileView
        employee={employee}
        department={employee.department}
        manager={employee.manager?.[0] ?? null}
      />
    </div>
  );
}
