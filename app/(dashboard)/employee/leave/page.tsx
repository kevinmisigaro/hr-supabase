import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { LeaveBalanceCard } from "@/components/leave/leave-balance";
import { LeaveRequestForm } from "@/components/leave/leave-request-form";
import { LeaveHistory } from "@/components/leave/leave-history";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";

export default async function LeavePage() {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get employee
  const { data: employee } = await supabase
    .from("employees")
    .select("id")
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

  // Get leave requests
  const { data: leaveRequests } = await supabase
    .from("leave_requests")
    .select("*, leave_type:leave_types(*)")
    .eq("employee_id", employee.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leave Management</h1>
          <p className="text-muted-foreground">
            Request time off and view your leave history
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Request Leave
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <LeaveRequestForm
              employeeId={employee.id}
              leaveTypes={leaveTypes || []}
              balances={leaveBalances || []}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Leave Balance */}
        <div className="lg:col-span-1">
          <LeaveBalanceCard
            leaveTypes={leaveTypes || []}
            balances={leaveBalances || []}
          />
        </div>

        {/* Leave History */}
        <div className="lg:col-span-2">
          <LeaveHistory requests={leaveRequests || []} />
        </div>
      </div>
    </div>
  );
}
