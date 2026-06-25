import { FormState } from "./types";

export const emptyForm: FormState = {
  name: "",
  description: "",
  scheduleType: "interval",
  intervalSeconds: "300",
  dailyTime: "09:00",
  method: "POST",
  url: "",
  headers: "{\n  \"Content-Type\": \"application/json\"\n}",
  body: "{\n  \"source\": \"TerraTick\"\n}",
  timeoutSeconds: "10"
};

export const taskScopeOptions = [
  { value: "all", label: "All" },
  { value: "owned", label: "Owned" },
  { value: "shared", label: "Shared" }
];

export const taskStatusOptions = [
  { value: "all", label: "All status" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" }
];

export const methodOptions = [
  { value: "GET", label: "GET" },
  { value: "POST", label: "POST" },
  { value: "PUT", label: "PUT" }
];

export const scheduleOptions = [
  { value: "interval", label: "Interval" },
  { value: "daily", label: "Daily" }
];

export const permissionOptions = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" }
];

export const resultOptions = [
  { value: "all", label: "All results" },
  { value: "success", label: "Success" },
  { value: "failed", label: "Failed" }
];

export const rangeOptions = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "custom", label: "Custom" }
];

export const statusCodeOptions = [
  { value: "all", label: "Any status" },
  { value: "2xx", label: "2xx success" },
  { value: "3xx", label: "3xx redirect" },
  { value: "4xx", label: "4xx client" },
  { value: "5xx", label: "5xx server" },
  { value: "custom", label: "Exact code" }
];
