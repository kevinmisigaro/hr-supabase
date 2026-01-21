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
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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

interface MobileNavProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNav({ role, isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname();

  const isManagementRoute = pathname.startsWith("/management");
  const navItems = isManagementRoute ? managementNavItems : employeeNavItems;

  const filteredItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(role);
  });

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="flex h-14 items-center border-b px-4">
          <SheetTitle className="flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6" />
            <span>HR ERP</span>
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 py-2">
          <nav className="grid gap-1 px-2">
            {filteredItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-gray-200 text-gray-900 dark:bg-gray-800 dark:text-white"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.title}</span>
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
              onClick={onClose}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>{isManagementRoute ? "Employee View" : "Management View"}</span>
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
