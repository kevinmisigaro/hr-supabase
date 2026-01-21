import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Calendar, Plus } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { ProfileCard } from "@/components/employee/profile-card";
import { CheckInButton } from "@/components/attendance/check-in-button";
import { LeaveBalanceCard } from "@/components/leave/leave-balance";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function EmployeeDashboardPage() {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get employee data with department and manager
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

  // Get today's attendance
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: todayAttendance } = await supabase
    .from("attendance")
    .select("*")
    .eq("employee_id", employee.id)
    .eq("date", today)
    .single();

  // Get leave types
  const { data: leaveTypes } = await supabase
    .from("leave_types")
    .select("*")
    .eq("is_active", true);

  // Get leave balances for current year
  const currentYear = new Date().getFullYear();
  const { data: leaveBalances } = await supabase
    .from("employee_leave_balances")
    .select("*")
    .eq("employee_id", employee.id)
    .eq("year", currentYear);

  // Get pending leave requests count
  const { count: pendingLeaves } = await supabase
    .from("leave_requests")
    .select("*", { count: "exact", head: true })
    .eq("employee_id", employee.id)
    .eq("status", "pending");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>
        <Link href="/employee/leave">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Request Leave
          </Button>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Profile Card */}
        <ProfileCard
          employee={employee}
          department={employee.department}
          manager={employee.manager?.[0] ?? null}
        />

        {/* Attendance Card */}
        <CheckInButton
          employeeId={employee.id}
          initialAttendance={todayAttendance}
        />

        {/* Leave Balance Card */}
        <div className="space-y-4">
          <LeaveBalanceCard
            leaveTypes={leaveTypes || []}
            balances={leaveBalances || []}
          />

          {pendingLeaves !== null && pendingLeaves > 0 && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-amber-500" />
                  <span className="text-sm">
                    {pendingLeaves} pending leave request{pendingLeaves !== 1 ? "s" : ""}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions />
    </div>
  );
}
