"use client";

import { useState, useEffect } from "react";
import { LogIn, LogOut, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Attendance } from "@/lib/types/database.types";

interface CheckInButtonProps {
  employeeId: number;
  initialAttendance?: Attendance | null;
}

export function CheckInButton({
  employeeId,
  initialAttendance,
}: CheckInButtonProps) {
  const [attendance, setAttendance] = useState<Attendance | null>(
    initialAttendance || null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const supabase = createClient();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const isCheckedIn = attendance?.check_in && !attendance?.check_out;
  const isCheckedOut = attendance?.check_in && attendance?.check_out;
  const isLate =
    attendance?.check_in &&
    new Date(attendance.check_in).getHours() >= 9 &&
    new Date(attendance.check_in).getMinutes() > 30;

  const handleCheckIn = async () => {
    setIsLoading(true);
    try {
      const now = new Date().toISOString();
      const today = format(new Date(), "yyyy-MM-dd");

      const { data, error } = await supabase
        .from("attendance")
        .insert({
          employee_id: employeeId,
          date: today,
          check_in: now,
          status: "present",
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          toast.error("You have already checked in today");
        } else {
          toast.error(error.message);
        }
        return;
      }

      setAttendance(data);
      toast.success(`Checked in at ${format(new Date(now), "h:mm a")}`);
    } catch (error) {
      toast.error("Failed to check in");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!attendance) return;

    setIsLoading(true);
    try {
      const now = new Date().toISOString();

      const { data, error } = await supabase
        .from("attendance")
        .update({
          check_out: now,
        })
        .eq("id", attendance.id)
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      setAttendance(data);
      const hoursWorked = data.hours_worked?.toFixed(1) || "0";
      toast.success(
        `Checked out at ${format(new Date(now), "h:mm a")}. Worked ${hoursWorked} hours.`
      );
    } catch (error) {
      toast.error("Failed to check out");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    if (isCheckedOut) {
      return (
        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
          <Clock className="mr-1 h-3 w-3" />
          Checked Out
        </Badge>
      );
    }
    if (isCheckedIn) {
      if (isLate) {
        return (
          <Badge variant="secondary" className="bg-amber-100 text-amber-800">
            <AlertCircle className="mr-1 h-3 w-3" />
            Late
          </Badge>
        );
      }
      return (
        <Badge variant="secondary" className="bg-green-100 text-green-800">
          <Clock className="mr-1 h-3 w-3" />
          Checked In
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="bg-gray-100 text-gray-800">
        Not Checked In
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">
            Today&apos;s Attendance
          </CardTitle>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <p className="text-3xl font-bold tabular-nums">
            {format(currentTime, "h:mm:ss a")}
          </p>
          <p className="text-sm text-muted-foreground">
            {format(currentTime, "EEEE, MMMM d, yyyy")}
          </p>
        </div>

        {attendance?.check_in && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Check-in</p>
              <p className="font-medium">
                {format(new Date(attendance.check_in), "h:mm a")}
              </p>
            </div>
            {attendance.check_out && (
              <div>
                <p className="text-muted-foreground">Check-out</p>
                <p className="font-medium">
                  {format(new Date(attendance.check_out), "h:mm a")}
                </p>
              </div>
            )}
          </div>
        )}

        {attendance?.hours_worked && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Hours Worked</p>
            <p className="text-lg font-semibold">
              {attendance.hours_worked.toFixed(1)} hours
            </p>
          </div>
        )}

        <div className="flex gap-2">
          {!isCheckedIn && !isCheckedOut && (
            <Button
              onClick={handleCheckIn}
              disabled={isLoading}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Check In
            </Button>
          )}

          {isCheckedIn && (
            <Button
              onClick={handleCheckOut}
              disabled={isLoading}
              variant="destructive"
              className="flex-1"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Check Out
            </Button>
          )}

          {isCheckedOut && (
            <Button disabled className="flex-1" variant="outline">
              Attendance Completed
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
