import Link from "next/link";
import { User, Building2, Briefcase, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Employee, Department } from "@/lib/types/database.types";

interface ProfileCardProps {
  employee: Employee;
  department?: Department | null;
  manager?: Employee | null;
}

export function ProfileCard({ employee, department, manager }: ProfileCardProps) {
  const initials = `${employee.first_name[0]}${employee.last_name[0]}`;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">My Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage
              src={employee.profile_photo_url || undefined}
              alt={`${employee.first_name} ${employee.last_name}`}
            />
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold">
              {employee.first_name} {employee.last_name}
            </h3>
            <p className="text-sm text-muted-foreground">
              {employee.employee_code}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Briefcase className="h-4 w-4" />
            <span>{employee.designation}</span>
          </div>
          {department && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Building2 className="h-4 w-4" />
              <span>{department.name}</span>
            </div>
          )}
          {manager && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>
                Reports to: {manager.first_name} {manager.last_name}
              </span>
            </div>
          )}
        </div>

        <Link href="/employee/profile">
          <Button variant="outline" className="w-full" size="sm">
            <User className="mr-2 h-4 w-4" />
            View Full Profile
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
