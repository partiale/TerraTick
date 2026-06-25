"use client";

import { ChevronDown, LogOut, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { User } from "@/lib/api";

export function UserMenu({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className="max-w-64">
          <UserCircle size={17} />
          <span className="truncate">{user.displayName || user.email}</span>
          <ChevronDown size={16} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <div className="px-3 py-2">
          <p className="truncate text-sm font-extrabold text-soil">{user.displayName || "Member workspace"}</p>
          <p className="truncate text-xs font-bold text-soil-soft">{user.email || user.id}</p>
        </div>
        <DropdownMenuSeparator className="my-1 h-px bg-soil/10" />
        <DropdownMenuItem onSelect={onLogout} className="text-danger">
          <LogOut size={16} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
