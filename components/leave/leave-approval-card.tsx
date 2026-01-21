"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Calendar, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { LeaveRequest, LeaveType, Employee } from "@/lib/types/database.types";

interface LeaveApprovalCardProps {
  request: LeaveRequest & {
    employee?: Employee;
    leave_type?: LeaveType;
  };
  approverId: string;
}

export function LeaveApprovalCard({ request, approverId }: LeaveApprovalCardProps) {
  const router = useRouter();
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const supabase = createClient();

  const employee = request.employee;
  const initials = employee
    ? `${employee.first_name[0]}${employee.last_name[0]}`
    : "??";

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      const { error } = await supabase
        .from("leave_requests")
        .update({
          status: "approved",
          approved_by: approverId,
          approval_date: new Date().toISOString(),
        })
        .eq("id", request.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      // Update leave balance - first get current balance, then increment
      const currentYear = new Date().getFullYear();
      const { data: balanceData } = await supabase
        .from("employee_leave_balances")
        .select("used_days")
        .eq("employee_id", request.employee_id)
        .eq("leave_type_id", request.leave_type_id)
        .eq("year", currentYear)
        .single();

      if (balanceData) {
        await supabase
          .from("employee_leave_balances")
          .update({
            used_days: balanceData.used_days + request.days_requested,
          })
          .eq("employee_id", request.employee_id)
          .eq("leave_type_id", request.leave_type_id)
          .eq("year", currentYear);
      }

      toast.success("Leave request approved");
      router.refresh();
    } catch (error) {
      toast.error("Failed to approve leave request");
      console.error(error);
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (rejectionReason.length < 10) {
      toast.error("Rejection reason must be at least 10 characters");
      return;
    }

    setIsRejecting(true);
    try {
      const { error } = await supabase
        .from("leave_requests")
        .update({
          status: "rejected",
          approved_by: approverId,
          approval_date: new Date().toISOString(),
          rejection_reason: rejectionReason,
        })
        .eq("id", request.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Leave request rejected");
      setShowRejectDialog(false);
      router.refresh();
    } catch (error) {
      toast.error("Failed to reject leave request");
      console.error(error);
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start gap-4">
          <Avatar className="h-10 w-10">
            <AvatarImage
              src={employee?.profile_photo_url || undefined}
              alt={employee ? `${employee.first_name} ${employee.last_name}` : "Employee"}
            />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>

          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <p className="font-medium">
                {employee
                  ? `${employee.first_name} ${employee.last_name}`
                  : "Unknown Employee"}
              </p>
              <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                Pending
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground">
              {employee?.designation || "No designation"}
            </p>

            <div className="flex items-center gap-2 text-sm mt-2">
              <Badge variant="outline">{request.leave_type?.name || "Leave"}</Badge>
              <span className="text-muted-foreground">•</span>
              <span>{request.days_requested} day{request.days_requested !== 1 ? "s" : ""}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                {format(new Date(request.start_date), "MMM d")} -{" "}
                {format(new Date(request.end_date), "MMM d, yyyy")}
              </span>
            </div>

            <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-900 rounded text-sm">
              <p className="text-muted-foreground font-medium">Reason:</p>
              <p>{request.reason}</p>
            </div>

            <p className="text-xs text-muted-foreground mt-2">
              Submitted: {format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button
          onClick={handleApprove}
          disabled={isApproving}
          className="flex-1 bg-green-600 hover:bg-green-700"
        >
          {isApproving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle className="mr-2 h-4 w-4" />
          )}
          Approve
        </Button>

        <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="flex-1">
              <XCircle className="mr-2 h-4 w-4" />
              Reject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Leave Request</DialogTitle>
              <DialogDescription>
                Please provide a reason for rejecting this leave request. This
                will be visible to the employee.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="rejection_reason">Rejection Reason *</Label>
                <Textarea
                  id="rejection_reason"
                  placeholder="Enter the reason for rejection (min 10 characters)..."
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
                {rejectionReason.length > 0 && rejectionReason.length < 10 && (
                  <p className="text-sm text-red-500">
                    Reason must be at least 10 characters ({rejectionReason.length}/10)
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowRejectDialog(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={isRejecting || rejectionReason.length < 10}
              >
                {isRejecting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Reject Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  );
}
