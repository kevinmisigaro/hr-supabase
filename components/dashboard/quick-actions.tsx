import Link from "next/link";
import { Clock, Calendar, FileText, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function QuickActions() {
  const actions = [
    {
      label: "View Attendance History",
      href: "/employee/attendance",
      icon: Clock,
    },
    {
      label: "My Leave Requests",
      href: "/employee/leave",
      icon: Calendar,
    },
    {
      label: "Update Profile",
      href: "/employee/profile",
      icon: User,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {actions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Button
                variant="outline"
                className="w-full justify-start h-auto py-3"
              >
                <action.icon className="mr-2 h-4 w-4" />
                <span className="text-sm">{action.label}</span>
              </Button>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
