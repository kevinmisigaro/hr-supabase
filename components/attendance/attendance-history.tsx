"use client";

import { format } from "date-fns";
import { Clock, AlertCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Attendance } from "@/lib/types/database.types";

interface AttendanceHistoryProps {
  attendance: Attendance[];
}

export function AttendanceHistory({ attendance }: AttendanceHistoryProps) {
  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      present: { className: "bg-green-100 text-green-800", label: "Present" },
      late: { className: "bg-amber-100 text-amber-800", label: "Late" },
      absent: { className: "bg-red-100 text-red-800", label: "Absent" },
      half_day: { className: "bg-yellow-100 text-yellow-800", label: "Half Day" },
      on_leave: { className: "bg-blue-100 text-blue-800", label: "On Leave" },
      holiday: { className: "bg-purple-100 text-purple-800", label: "Holiday" },
    };

    const variant = variants[status] || variants.present;
    return (
      <Badge variant="secondary" className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  if (attendance.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <Clock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Attendance Records</h3>
            <p className="text-sm text-muted-foreground">
              You don&apos;t have any attendance records for this period.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Attendance History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Check In</TableHead>
                <TableHead>Check Out</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">
                    {format(new Date(record.date), "EEE, MMM d")}
                  </TableCell>
                  <TableCell>
                    {record.check_in
                      ? format(new Date(record.check_in), "h:mm a")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    {record.check_out
                      ? format(new Date(record.check_out), "h:mm a")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    {record.hours_worked
                      ? `${record.hours_worked.toFixed(1)} hrs`
                      : "-"}
                  </TableCell>
                  <TableCell>{getStatusBadge(record.status)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
