import { FormEvent } from "react";
import { Execution, HttpMethod, Permission, ScheduleType, Share, Task } from "@/lib/api";

export type FormState = {
  name: string;
  description: string;
  scheduleType: ScheduleType;
  intervalSeconds: string;
  dailyTime: string;
  method: HttpMethod;
  url: string;
  headers: string;
  body: string;
  timeoutSeconds: string;
};

export type TaskScope = "all" | "owned" | "shared";
export type StatusScope = "all" | "active" | "paused";
export type ExecutionTab = "overview" | "request" | "response" | "history";
export type ExecutionStatusScope = "all" | "success" | "failed";
export type ExecutionRange = "today" | "7d" | "30d" | "custom";
export type StatusCodeScope = "all" | "2xx" | "3xx" | "4xx" | "5xx" | "custom";

export type ShareFormState = {
  target: string;
  permission: Exclude<Permission, "owner">;
};

export type TaskFormProps = {
  busy: boolean;
  editingId: string | null;
  form: FormState;
  setForm: (form: FormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancelEdit: () => void;
};

export type TaskCardProps = {
  task: Task;
  expanded: boolean;
  executions: Execution[];
  selectedExecution: Execution | null;
  executionTab: ExecutionTab;
  expandedRunId: string;
  onExecutionTabChange: (tab: ExecutionTab) => void;
  onSelect: () => void;
  onEdit: () => void;
  onRun: () => void;
  onToggleStatus: () => void;
  onShare: () => void;
  onDelete: () => void;
  onToggleRun: (execution: Execution) => void;
};

export type SharePanelProps = {
  taskName: string;
  shareForm: ShareFormState;
  shares: Share[];
  onChange: (value: ShareFormState) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onRevoke: (userId: string) => void;
};
