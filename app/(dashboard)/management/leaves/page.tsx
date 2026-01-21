import { redirect } from "next/navigation";
import { format } from "date-fns";
import { Calendar, CheckCircle, XCircle, Clock } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { LeaveApprovalCard } from "@/components/leave/leave-approval-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function LeavesPage() {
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

  // Get leave requests based on role
  let leaveRequestsQuery = supabase
    .from("leave_requests")
    .select("*, employee:employees!inner(*), leave_type:leave_types(*)")
    .eq("employee.is_active", true)
    .order("created_at", { ascending: false });

  if (!isAdmin && currentEmployee) {
    leaveRequestsQuery = leaveRequestsQuery.eq(
      "employee.manager_id",
      currentEmployee.id
    );
  }

  const { data: leaveRequests } = await leaveRequestsQuery;

  const pendingRequests = leaveRequests?.filter((r) => r.status === "pending") || [];
  const approvedRequests = leaveRequests?.filter((r) => r.status === "approved") || [];
  const rejectedRequests = leaveRequests?.filter((r) => r.status === "rejected") || [];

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
    };

    const variant = variants[status] || variants.pending;
    return (
      <Badge variant="secondary" className={variant.className}>
        {variant.icon}
        {variant.label}
      </Badge>
    );
  };

  const RequestsTable = ({
    requests,
  }: {
    requests: typeof leaveRequests;
  }) => (
    <Card>
      <CardContent className="pt-6">
        {requests && requests.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {request.employee?.first_name} {request.employee?.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {request.employee?.designation}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{request.leave_type?.name}</TableCell>
                    <TableCell>
                      {format(new Date(request.start_date), "MMM d")} -{" "}
                      {format(new Date(request.end_date), "MMM d")}
                    </TableCell>
                    <TableCell>{request.days_requested}</TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(request.created_at), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-8">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No requests found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leave Approvals</h1>
        <p className="text-muted-foreground">
          Review and manage {isAdmin ? "all" : "team"} leave requests
        </p>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({approvedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({rejectedRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingRequests.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingRequests.map((request) => (
                <LeaveApprovalCard
                  key={request.id}
                  request={request}
                  approverId={user.id}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
                  <h3 className="text-lg font-medium">All Caught Up!</h3>
                  <p className="text-muted-foreground">
                    No pending leave requests to review.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="approved">
          <RequestsTable requests={approvedRequests} />
        </TabsContent>

        <TabsContent value="rejected">
          <RequestsTable requests={rejectedRequests} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
