import { redirect } from "next/navigation";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Clock, CheckCircle, XCircle, Calendar, Users } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ManagementAttendancePage() {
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
  const today = format(new Date(), "yyyy-MM-dd");

  // Get employees based on role
  let employeesQuery = supabase
    .from("employees")
    .select("*")
    .eq("is_active", true)
    .order("first_name");

  if (!isAdmin && currentEmployee) {
    employeesQuery = employeesQuery.eq("manager_id", currentEmployee.id);
  }

  const { data: employees } = await employeesQuery;

  // Get today's attendance
  let attendanceQuery = supabase
    .from("attendance")
    .select("*, employee:employees!inner(*)")
    .eq("date", today)
    .eq("employee.is_active", true);

  if (!isAdmin && currentEmployee) {
    attendanceQuery = attendanceQuery.eq("employee.manager_id", currentEmployee.id);
  }

  const { data: todayAttendance } = await attendanceQuery;

  // Calculate stats
  const totalEmployees = employees?.length || 0;
  const presentCount = todayAttendance?.filter(
    (a) => a.status === "present" || a.status === "late"
  ).length || 0;
  const absentCount = totalEmployees - presentCount;
  const lateCount = todayAttendance?.filter((a) => a.status === "late").length || 0;

  // Create attendance map for quick lookup
  const attendanceMap = new Map(
    todayAttendance?.map((a) => [a.employee_id, a]) || []
  );

  const getStatusBadge = (status?: string) => {
    if (!status) {
      return (
        <Badge variant="secondary" className="bg-gray-100 text-gray-800">
          Not Checked In
        </Badge>
      );
    }

    const variants: Record<string, { className: string; label: string }> = {
      present: { className: "bg-green-100 text-green-800", label: "Present" },
      late: { className: "bg-amber-100 text-amber-800", label: "Late" },
      absent: { className: "bg-red-100 text-red-800", label: "Absent" },
      half_day: { className: "bg-yellow-100 text-yellow-800", label: "Half Day" },
      on_leave: { className: "bg-blue-100 text-blue-800", label: "On Leave" },
    };

    const variant = variants[status] || variants.present;
    return (
      <Badge variant="secondary" className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isAdmin ? "Organization" : "Team"} Attendance
        </h1>
        <p className="text-muted-foreground">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Employees"
          value={totalEmployees}
          description={isAdmin ? "Active employees" : "Team members"}
          icon={<Users className="h-4 w-4 text-blue-500" />}
        />
        <StatsCard
          title="Present Today"
          value={presentCount}
          description={`${Math.round((presentCount / totalEmployees) * 100) || 0}% attendance`}
          icon={<CheckCircle className="h-4 w-4 text-green-500" />}
        />
        <StatsCard
          title="Not Checked In"
          value={absentCount}
          description="Pending check-in"
          icon={<XCircle className="h-4 w-4 text-red-500" />}
        />
        <StatsCard
          title="Late Arrivals"
          value={lateCount}
          description="After 9:30 AM"
          icon={<Clock className="h-4 w-4 text-amber-500" />}
        />
      </div>

      {/* Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          {employees && employees.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((employee) => {
                    const attendance = attendanceMap.get(employee.id);
                    const initials = `${employee.first_name[0]}${employee.last_name[0]}`;

                    return (
                      <TableRow key={employee.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={employee.profile_photo_url || undefined}
                                alt={`${employee.first_name} ${employee.last_name}`}
                              />
                              <AvatarFallback className="text-xs">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">
                                {employee.first_name} {employee.last_name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {employee.designation}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>-</TableCell>
                        <TableCell>
                          {attendance?.check_in
                            ? format(new Date(attendance.check_in), "h:mm a")
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {attendance?.check_out
                            ? format(new Date(attendance.check_out), "h:mm a")
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {attendance?.hours_worked
                            ? `${attendance.hours_worked.toFixed(1)} hrs`
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(attendance?.status)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                No {isAdmin ? "employees" : "team members"} found
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
