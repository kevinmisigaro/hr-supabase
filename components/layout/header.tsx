"use client";

import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserNav } from "./user-nav";
import { NotificationsDropdown } from "./notifications-dropdown";
import type { Profile, Employee } from "@/lib/types/database.types";

interface HeaderProps {
  profile: Profile;
  employee: Employee | null;
  onMenuClick: () => void;
}

export function Header({ profile, employee, onMenuClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 flex h-14 items-center gap-4 border-b bg-white dark:bg-gray-950 px-4 lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Toggle menu</span>
      </Button>

      <div className="flex-1">
        <h1 className="text-lg font-semibold">
          {employee
            ? `Welcome, ${employee.first_name}!`
            : `Welcome!`}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <NotificationsDropdown userId={profile.id} />
        <UserNav profile={profile} employee={employee} />
      </div>
    </header>
  );
}
