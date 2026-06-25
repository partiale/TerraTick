import { Execution, Permission, Task, User } from "@/lib/api";
import { ExecutionRange, StatusCodeScope } from "./types";

export function formatSchedule(task: Task) {
  if (task.scheduleType === "daily") {
    return `Daily ${task.dailyTime} UTC`;
  }
  return `Every ${task.intervalSeconds}s`;
}

export function formatDate(value?: string) {
  if (!value) {
    return "-";
  }
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function taskName(tasks: Task[], taskId: string) {
  return tasks.find((task) => task.id === taskId)?.name ?? "Archived task";
}

export function canEdit(permission?: Permission) {
  return permission === "owner" || permission === "editor";
}

export function permissionLabel(permission?: Permission) {
  switch (permission) {
    case "owner":
      return "Owner";
    case "editor":
      return "Editor";
    case "viewer":
      return "Viewer";
    default:
      return "Private";
  }
}

export function workspaceTitle(user: User | null) {
  if (!user) {
    return "Local workspace";
  }
  if (user.type === "member") {
    return user.displayName || user.email || "Member workspace";
  }
  return "Browser Guest";
}

export function workspaceSubtitle(user: User | null) {
  if (!user) {
    return "Create a task whenever you are ready.";
  }
  if (user.type === "member") {
    return user.email ? `Signed in as ${user.email}` : `User ID ${user.id}`;
  }
  return `Guest ID ${user.id}`;
}

export function executionDateRange(range: ExecutionRange, customStart: string, customEnd: string) {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (range === "custom") {
    if (!customStart || !customEnd) {
      return null;
    }
    const start = new Date(`${customStart}T00:00:00`);
    const end = new Date(`${customEnd}T23:59:59.999`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return null;
    }
    return { start, end };
  }
  const days = range === "today" ? 1 : range === "7d" ? 7 : 30;
  const start = new Date(today);
  start.setDate(today.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  return { start, end: today };
}

export function isExecutionInRange(execution: Execution, start: Date, end: Date) {
  const finishedAt = new Date(execution.finishedAt);
  return !Number.isNaN(finishedAt.getTime()) && finishedAt >= start && finishedAt <= end;
}

export function executionUrl(execution: Execution) {
  return execution.request?.url ?? "";
}

export function executionStatusCode(execution: Execution) {
  return execution.response?.statusCode || execution.statusCode || 0;
}

export function matchesStatusCode(execution: Execution, scope: StatusCodeScope, exactCode: string) {
  const statusCode = executionStatusCode(execution);
  if (scope === "all") {
    return true;
  }
  if (scope === "custom") {
    const parsed = Number(exactCode);
    return Number.isInteger(parsed) && statusCode === parsed;
  }
  const lower = Number(scope[0]) * 100;
  return statusCode >= lower && statusCode < lower + 100;
}
