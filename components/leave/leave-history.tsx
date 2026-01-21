"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Calendar, Clock, AlertCircle, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { LeaveRequest, LeaveType } from "@/lib/types/database.types";

interface LeaveHistoryProps {
  requests: (LeaveRequest & { leave_type?: LeaveType })[];
  onUpdate?: () => void;
}

export function LeaveHistory({ requests, onUpdate }: LeaveHistoryProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const supabase = createClient();

  const getStatusBadge = (status: string) => {
    const variants: Record<
      string,
      { className: string; icon: React.ReactNode; label: string }
    > = {
      pending: {
        className: "bg-amber-100 text-amber-800",
        icon: <Clock className="mr-1 h-3 w-3" />,
        label: "Pending",
      },
      approved: {
        className: "bg-green-100 text-green-800",
        icon: <CheckCircle className="mr-1 h-3 w-3" />,
        label: "Approved",
      },
      rejected: {
        className: "bg-red-100 text-red-800",
        icon: <XCircle className="mr-1 h-3 w-3" />,
        label: "Rejected",
      },
      cancelled: {
        className: "bg-gray-100 text-gray-800",
        icon: <AlertCircle className="mr-1 h-3 w-3" />,
        label: "Cancelled",
      },
    };

    const variant = variants[status] || variants.pending;
    return (
      <Badge variant="secondary" className={variant.className}>
        {variant.icon}
        {variant.label}
      </Badge>
    );
  };

  const handleCancel = async (id: number) => {
    setCancellingId(id);
    try {
      const { error } = await supabase
        .from("leave_requests")
        .update({ status: "cancelled" })
        .eq("id", id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Leave request cancelled");
      onUpdate?.();
    } catch (error) {
      toast.error("Failed to cancel request");
      console.error(error);
    } finally {
      setCancellingId(null);
    }
  };

  const filterByStatus = (status?: string) => {
    if (!status) return requests;
    return requests.filter((r) => r.status === status);
  };

  const RequestCard = ({ request }: { request: LeaveRequest & { leave_type?: LeaveType } }) => (
    <Card key={request.id}>
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {getStatusBadge(request.status)}
              <span className="font-medium">
                {request.leave_type?.name || "Leave"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                {format(new Date(request.start_date), "MMM d")} -{" "}
                {format(new Date(request.end_date), "MMM d, yyyy")}
              </span>
              <span className="text-muted-foreground">
                ({request.days_requested} day{request.days_requested !== 1 ? "s" : ""})
              </span>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {request.reason}
            </p>
            <p className="text-xs text-muted-foreground">
              Submitted: {format(new Date(request.created_at), "MMM d, yyyy")}
            </p>
            {request.status === "rejected" && request.rejection_reason && (
              <div className="mt-2 p-2 bg-red-50 rounded text-sm text-red-700">
                <strong>Rejection reason:</strong> {request.rejection_reason}
              </div>
            )}
          </div>

          {request.status === "pending" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  Cancel
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel Leave Request?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to cancel this leave request? This
                    action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Request</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleCancel(request.id)}
                    disabled={cancellingId === request.id}
                  >
                    {cancellingId === request.id && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Cancel Request
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <Tabs defaultValue="all" className="space-y-4">
      <TabsList>
        <TabsTrigger value="all">All ({requests.length})</TabsTrigger>
        <TabsTrigger value="pending">
          Pending ({filterByStatus("pending").length})
        </TabsTrigger>
        <TabsTrigger value="approved">
          Approved ({filterByStatus("approved").length})
        </TabsTrigger>
        <TabsTrigger value="rejected">
          Rejected ({filterByStatus("rejected").length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all" className="space-y-4">
        {requests.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No Leave Requests</h3>
                <p className="text-sm text-muted-foreground">
                  You haven&apos;t submitted any leave requests yet.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          requests.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))
        )}
      </TabsContent>

      {["pending", "approved", "rejected"].map((status) => (
        <TabsContent key={status} value={status} className="space-y-4">
          {filterByStatus(status).length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">
                    No {status.charAt(0).toUpperCase() + status.slice(1)} Requests
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    You don&apos;t have any {status} leave requests.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            filterByStatus(status).map((request) => (
              <RequestCard key={request.id} request={request} />
            ))
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
