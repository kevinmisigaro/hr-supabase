"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  User,
  Clock,
  Calendar,
  Users,
  ClipboardList,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { UserRole } from "@/lib/types/database.types";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const employeeNavItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/employee/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "My Profile",
    href: "/employee/profile",
    icon: User,
  },
  {
    title: "Attendance",
    href: "/employee/attendance",
    icon: Clock,
  },
  {
    title: "Leave",
    href: "/employee/leave",
    icon: Calendar,
  },
];

const managementNavItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/management/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Employees",
    href: "/management/employees",
    icon: Users,
    roles: ["admin"],
  },
  {
    title: "Attendance",
    href: "/management/attendance",
    icon: Clock,
  },
  {
    title: "Leave Approvals",
    href: "/management/leaves",
    icon: ClipboardList,
  },
];

interface SidebarProps {
  role: UserRole;
  isCollapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ role, isCollapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  const isManagementRoute = pathname.startsWith("/management");
  const navItems = isManagementRoute ? managementNavItems : employeeNavItems;

  const filteredItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(role);
  });

  return (
    <div
      className={cn(
        "relative flex flex-col border-r bg-gray-50 dark:bg-gray-900 transition-all duration-300",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-14 items-center border-b px-4">
        {!isCollapsed && (
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <LayoutDashboard className="h-6 w-6" />
            <span>HR ERP</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={cn("ml-auto", isCollapsed && "mx-auto")}
          onClick={onToggle}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <ScrollArea className="flex-1 py-2">
        <nav className="grid gap-1 px-2">
          {filteredItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-gray-200 text-gray-900 dark:bg-gray-800 dark:text-white"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
                  isCollapsed && "justify-center px-2"
                )}
                title={isCollapsed ? item.title : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span>{item.title}</span>}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Role Switcher for Manager/Admin */}
      {(role === "manager" || role === "admin") && (
        <div className="border-t p-2">
          <Link
            href={isManagementRoute ? "/employee/dashboard" : "/management/dashboard"}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
              isCollapsed && "justify-center px-2"
            )}
            title={isCollapsed ? (isManagementRoute ? "Employee View" : "Management View") : undefined}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!isCollapsed && (
              <span>{isManagementRoute ? "Employee View" : "Management View"}</span>
            )}
          </Link>
        </div>
      )}
    </div>
  );
}
