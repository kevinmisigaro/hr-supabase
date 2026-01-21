import { redirect } from "next/navigation";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { CheckInButton } from "@/components/attendance/check-in-button";
import { AttendanceHistory } from "@/components/attendance/attendance-history";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, CheckCircle, XCircle, Calendar } from "lucide-react";
import type { Attendance } from "@/lib/types/database.types";

export default async function AttendancePage() {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get employee
  const { data: employeeData } = (await supabase
    .from("employees")
    .select("id")
    .eq("user_id", user.id)
    .single()) as { data: { id: number } | null };

  if (!employeeData) {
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

  const employeeId = employeeData.id;

  // Get today's attendance
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: todayAttendance } = (await supabase
    .from("attendance")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("date", today)
    .single()) as { data: Attendance | null };

  // Get this month's attendance
  const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(new Date()), "yyyy-MM-dd");

  const { data: monthAttendance } = (await supabase
    .from("attendance")
    .select("*")
    .eq("employee_id", employeeId)
    .gte("date", monthStart)
    .lte("date", monthEnd)
    .order("date", { ascending: false })) as { data: Attendance[] | null };

  // Calculate stats
  const presentDays =
    monthAttendance?.filter(
      (a) => a.status === "present" || a.status === "late",
    ).length || 0;
  const absentDays =
    monthAttendance?.filter((a) => a.status === "absent").length || 0;
  const totalHours =
    monthAttendance?.reduce((sum, a) => sum + (a.hours_worked || 0), 0) || 0;
  const lateDays =
    monthAttendance?.filter((a) => a.status === "late").length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Attendance</h1>
        <p className="text-muted-foreground">
          Track your daily attendance and view history
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Present Days"
          value={presentDays}
          description="This month"
          icon={<CheckCircle className="h-4 w-4 text-green-500" />}
        />
        <StatsCard
          title="Absent Days"
          value={absentDays}
          description="This month"
          icon={<XCircle className="h-4 w-4 text-red-500" />}
        />
        <StatsCard
          title="Late Arrivals"
          value={lateDays}
          description="This month"
          icon={<Clock className="h-4 w-4 text-amber-500" />}
        />
        <StatsCard
          title="Total Hours"
          value={`${totalHours.toFixed(1)} hrs`}
          description="This month"
          icon={<Calendar className="h-4 w-4 text-blue-500" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Check-in Card */}
        <div className="lg:col-span-1">
          <CheckInButton
            employeeId={employeeId}
            initialAttendance={todayAttendance}
          />
        </div>

        {/* Attendance History */}
        <div className="lg:col-span-2">
          <AttendanceHistory attendance={monthAttendance || []} />
        </div>
      </div>
    </div>
  );
}
