"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, differenceInBusinessDays, addDays } from "date-fns";
import { CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import {
  leaveRequestSchema,
  type LeaveRequestFormData,
} from "@/lib/validations/leave.schema";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { LeaveType, LeaveBalance } from "@/lib/types/database.types";

interface LeaveRequestFormProps {
  employeeId: number;
  leaveTypes: LeaveType[];
  balances: LeaveBalance[];
}

export function LeaveRequestForm({
  employeeId,
  leaveTypes,
  balances,
}: LeaveRequestFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLeaveType, setSelectedLeaveType] = useState<LeaveType | null>(null);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [daysRequested, setDaysRequested] = useState(0);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    watch,
  } = useForm<LeaveRequestFormData>({
    resolver: zodResolver(leaveRequestSchema),
  });

  // Calculate days when dates change
  useEffect(() => {
    if (startDate && endDate) {
      const days = differenceInBusinessDays(endDate, startDate) + 1;
      setDaysRequested(Math.max(1, days));
    } else {
      setDaysRequested(0);
    }
  }, [startDate, endDate]);

  const getBalanceForType = (leaveTypeId: number) => {
    const balance = balances.find((b) => b.leave_type_id === leaveTypeId);
    const leaveType = leaveTypes.find((t) => t.id === leaveTypeId);
    const total = balance?.total_days || leaveType?.days_allowed || 0;
    const used = balance?.used_days || 0;
    return total - used;
  };

  const handleLeaveTypeChange = (value: string) => {
    const leaveType = leaveTypes.find((t) => t.id === parseInt(value));
    setSelectedLeaveType(leaveType || null);
    setValue("leave_type_id", parseInt(value));
  };

  const handleStartDateChange = (date: Date | undefined) => {
    setStartDate(date);
    if (date) {
      setValue("start_date", format(date, "yyyy-MM-dd"));
      // If end date is before start date, reset it
      if (endDate && date > endDate) {
        setEndDate(undefined);
        setValue("end_date", "");
      }
    }
  };

  const handleEndDateChange = (date: Date | undefined) => {
    setEndDate(date);
    if (date) {
      setValue("end_date", format(date, "yyyy-MM-dd"));
    }
  };

  const onSubmit = async (data: LeaveRequestFormData) => {
    setIsLoading(true);

    try {
      // Check balance
      const availableBalance = getBalanceForType(data.leave_type_id);
      if (daysRequested > availableBalance) {
        toast.error(
          `Insufficient leave balance. You have ${availableBalance} days available.`
        );
        setIsLoading(false);
        return;
      }

      // Create leave request
      const { error } = await supabase.from("leave_requests").insert({
        employee_id: employeeId,
        leave_type_id: data.leave_type_id,
        start_date: data.start_date,
        end_date: data.end_date,
        days_requested: daysRequested,
        reason: data.reason,
        status: "pending",
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Leave request submitted successfully");
      router.refresh();
      router.push("/employee/leave");
    } catch (error) {
      toast.error("Failed to submit leave request");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const availableBalance = selectedLeaveType
    ? getBalanceForType(selectedLeaveType.id)
    : 0;

  const isInsufficientBalance =
    selectedLeaveType != null && daysRequested > availableBalance;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Leave</CardTitle>
        <CardDescription>
          Submit a new leave request for approval
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          {/* Leave Type */}
          <div className="space-y-2">
            <Label>Leave Type *</Label>
            <Select onValueChange={handleLeaveTypeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select leave type" />
              </SelectTrigger>
              <SelectContent>
                {leaveTypes.map((type) => {
                  const balance = getBalanceForType(type.id);
                  return (
                    <SelectItem key={type.id} value={type.id.toString()}>
                      {type.name} ({balance} days available)
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {errors.leave_type_id && (
              <p className="text-sm text-red-500">
                {errors.leave_type_id.message}
              </p>
            )}
            {selectedLeaveType && (
              <p className="text-sm text-muted-foreground">
                Available balance: {availableBalance} days
              </p>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={handleStartDateChange}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.start_date && (
                <p className="text-sm text-red-500">
                  {errors.start_date.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>End Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={handleEndDateChange}
                    disabled={(date) =>
                      date < (startDate || new Date())
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.end_date && (
                <p className="text-sm text-red-500">
                  {errors.end_date.message}
                </p>
              )}
            </div>
          </div>

          {/* Days Calculated */}
          {daysRequested > 0 && (
            <Alert>
              <AlertDescription>
                Total days requested: <strong>{daysRequested} day(s)</strong>{" "}
                (excluding weekends)
              </AlertDescription>
            </Alert>
          )}

          {isInsufficientBalance && (
            <Alert variant="destructive">
              <AlertDescription>
                Insufficient leave balance. You have {availableBalance} days
                available but requesting {daysRequested} days.
              </AlertDescription>
            </Alert>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason *</Label>
            <Textarea
              id="reason"
              placeholder="Please provide a reason for your leave request..."
              rows={4}
              {...register("reason")}
              disabled={isLoading}
            />
            {errors.reason && (
              <p className="text-sm text-red-500">{errors.reason.message}</p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isLoading || isInsufficientBalance}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit Request
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
