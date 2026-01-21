import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Users, Clock, Calendar, ClipboardList, AlertCircle } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function ManagementDashboardPage() {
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

  if (!profile || profile.role === "employee") {
    redirect("/employee/dashboard");
  }

  // Get current employee
  const { data: currentEmployee } = await supabase
    .from("employees")
    .select("id")
    .eq("user_id", user.id)
    .single();

  const isAdmin = profile.role === "admin";

  // Get employee stats
  let totalEmployeesQuery = supabase
    .from("employees")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);

  if (!isAdmin && currentEmployee) {
    totalEmployeesQuery = totalEmployeesQuery.eq("manager_id", currentEmployee.id);
  }

  const { count: totalEmployees } = await totalEmployeesQuery;

  // Get today's attendance stats
  const today = format(new Date(), "yyyy-MM-dd");
  let attendanceQuery = supabase
    .from("attendance")
    .select("*, employee:employees!inner(*)")
    .eq("date", today)
    .eq("employee.is_active", true);

  if (!isAdmin && currentEmployee) {
    attendanceQuery = attendanceQuery.eq("employee.manager_id", currentEmployee.id);
  }

  const { data: todayAttendance } = await attendanceQuery;

  const presentToday = todayAttendance?.filter(
    (a) => a.status === "present" || a.status === "late"
  ).length || 0;

  // Get pending leave requests
  let pendingLeavesQuery = supabase
    .from("leave_requests")
    .select("*, employee:employees!inner(*), leave_type:leave_types(*)")
    .eq("status", "pending")
    .eq("employee.is_active", true)
    .order("created_at", { ascending: false })
    .limit(5);

  if (!isAdmin && currentEmployee) {
    pendingLeavesQuery = pendingLeavesQuery.eq("employee.manager_id", currentEmployee.id);
  }

  const { data: pendingLeaves, count: pendingLeavesCount } = await supabase
    .from("leave_requests")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending");

  const { data: recentPendingLeaves } = await pendingLeavesQuery;

  // Get employees on leave today
  const { data: onLeaveToday } = await supabase
    .from("leave_requests")
    .select("*, employee:employees(*)")
    .eq("status", "approved")
    .lte("start_date", today)
    .gte("end_date", today);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Management Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of {isAdmin ? "organization" : "team"} metrics
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title={isAdmin ? "Total Employees" : "Team Members"}
          value={totalEmployees || 0}
          description="Active employees"
          icon={<Users className="h-4 w-4 text-blue-500" />}
        />
        <StatsCard
          title="Present Today"
          value={presentToday}
          description={`Out of ${totalEmployees || 0}`}
          icon={<Clock className="h-4 w-4 text-green-500" />}
        />
        <StatsCard
          title="On Leave Today"
          value={onLeaveToday?.length || 0}
          description="Employees on leave"
          icon={<Calendar className="h-4 w-4 text-purple-500" />}
        />
        <StatsCard
          title="Pending Approvals"
          value={pendingLeavesCount || 0}
          description="Leave requests"
          icon={<ClipboardList className="h-4 w-4 text-amber-500" />}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Pending Leave Requests */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Pending Leave Requests</CardTitle>
            <Link href="/management/leaves">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentPendingLeaves && recentPendingLeaves.length > 0 ? (
              <div className="space-y-4">
                {recentPendingLeaves.map((request) => (
                  <div
                    key={request.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">
                        {request.employee?.first_name} {request.employee?.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {request.leave_type?.name} •{" "}
                        {format(new Date(request.start_date), "MMM d")} -{" "}
                        {format(new Date(request.end_date), "MMM d")}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                      {request.days_requested} day{request.days_requested !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No pending requests</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* On Leave Today */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">On Leave Today</CardTitle>
          </CardHeader>
          <CardContent>
            {onLeaveToday && onLeaveToday.length > 0 ? (
              <div className="space-y-4">
                {onLeaveToday.map((leave) => (
                  <div
                    key={leave.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                  >
                    <div>
                      <p className="font-medium">
                        {leave.employee?.first_name} {leave.employee?.last_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {leave.employee?.designation}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                      On Leave
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No one on leave today</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Link href="/management/employees/new">
                <Button>
                  <Users className="mr-2 h-4 w-4" />
                  Add Employee
                </Button>
              </Link>
              <Link href="/management/employees">
                <Button variant="outline">
                  View All Employees
                </Button>
              </Link>
              <Link href="/management/leaves">
                <Button variant="outline">
                  Manage Leave Requests
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
