"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { LeaveType, LeaveBalance } from "@/lib/types/database.types";

interface LeaveBalanceCardProps {
  leaveTypes: LeaveType[];
  balances: LeaveBalance[];
}

export function LeaveBalanceCard({
  leaveTypes,
  balances,
}: LeaveBalanceCardProps) {
  const getBalanceForType = (leaveTypeId: number) => {
    return balances.find((b) => b.leave_type_id === leaveTypeId);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 75) return "bg-green-500";
    if (percentage >= 50) return "bg-yellow-500";
    if (percentage >= 25) return "bg-orange-500";
    return "bg-red-500";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Leave Balance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {leaveTypes.map((leaveType) => {
          const balance = getBalanceForType(leaveType.id);
          const total = balance?.total_days || leaveType.days_allowed;
          const used = balance?.used_days || 0;
          const remaining = total - used;
          const percentage = total > 0 ? (remaining / total) * 100 : 0;

          return (
            <div key={leaveType.id} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{leaveType.name}</span>
                <span className="text-muted-foreground">
                  {remaining} / {total} days
                </span>
              </div>
              <Progress
                value={percentage}
                className="h-2"
              />
            </div>
          );
        })}

        {leaveTypes.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No leave types available
          </p>
        )}
      </CardContent>
    </Card>
  );
}
