export type ScheduleType = "interval" | "daily";
export type TaskStatus = "active" | "paused";
export type HttpMethod = "GET" | "POST" | "PUT";
export type UserType = "guest" | "member";
export type Permission = "owner" | "editor" | "viewer";

export type User = {
  id: string;
  type: UserType;
  displayName: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  ownerId: string;
  accessLevel?: Permission;
  name: string;
  description: string;
  status: TaskStatus;
  scheduleType: ScheduleType;
  intervalSeconds?: number;
  dailyTime?: string;
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutSeconds: number;
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
  nextRunAt?: string;
  lastStatusCode?: number;
  lastError?: string;
};

export type Execution = {
  id: string;
  logId?: string;
  taskId: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  statusCode?: number;
  error?: string;
  responseBody?: string;
  request: ExecutionRequest;
  response: ExecutionResponse;
};

export type ExecutionPage = {
  items: Execution[];
  nextOffset: number;
  hasMore: boolean;
};

export type ExecutionRequest = {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: string;
};

export type ExecutionResponse = {
  statusCode?: number;
  headers?: Record<string, string>;
  body?: string;
  bodyTruncated: boolean;
};

export type TaskInput = {
  name: string;
  description: string;
  scheduleType: ScheduleType;
  intervalSeconds?: number;
  dailyTime?: string;
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutSeconds: number;
};

export type AuthResponse = {
  user: User;
  token?: string;
};

export type Share = {
  id: string;
  taskId: string;
  userId: string;
  permission: Exclude<Permission, "owner">;
  createdAt: string;
  updatedAt: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const TOKEN_KEY = "terratick.token";
const FINGERPRINT_KEY = "terratick.guestFingerprint";
const FINGERPRINT_V2_KEY = "terratick.guestFingerprint.v2";

type RequestOptions = {
  ensureGuest?: boolean;
};

async function request<T>(path: string, init?: RequestInit, options: RequestOptions = {}): Promise<T> {
  const authHeaders = await getAuthHeaders(options.ensureGuest);
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  Object.entries(authHeaders).forEach(([key, value]) => headers.set(key, value));

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(payload.error ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export const api = {
  me: () => request<User>("/api/me"),
  identifyGuest: async () =>
    request<AuthResponse>("/api/auth/guest", {
      method: "POST",
      body: JSON.stringify({ fingerprint: await getGuestFingerprint(true) })
    }),
  register: (input: { displayName: string; email: string; password: string }) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input)
    }),
  login: (input: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input)
    }),
  saveToken: (token: string) => {
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clearToken: () => {
    window.localStorage.removeItem(TOKEN_KEY);
  },
  hasToken: () => typeof window !== "undefined" && Boolean(window.localStorage.getItem(TOKEN_KEY)),
  hasGuestFingerprint: () =>
    typeof window !== "undefined" &&
    (Boolean(window.localStorage.getItem(FINGERPRINT_V2_KEY)) || Boolean(window.localStorage.getItem(FINGERPRINT_KEY))),
  searchUsers: (query: string) => request<User[]>(`/api/users?query=${encodeURIComponent(query)}`),
  listTasks: () => request<Task[]>("/api/tasks"),
  createTask: (input: TaskInput) =>
    request<Task>(
      "/api/tasks",
      {
        method: "POST",
        body: JSON.stringify(input)
      },
      { ensureGuest: true }
    ),
  updateTask: (id: string, input: TaskInput) =>
    request<Task>(`/api/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(input)
    }),
  setTaskStatus: (id: string, status: TaskStatus) =>
    request<Task>(`/api/tasks/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    }),
  runTask: (id: string) =>
    request<Execution>(`/api/tasks/${id}/run`, {
      method: "POST"
    }),
  deleteTask: (id: string) =>
    request<void>(`/api/tasks/${id}`, {
      method: "DELETE"
    }),
  listExecutions: (params: { taskId?: string; date?: string; limit?: number; offset?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.taskId) {
      query.set("taskId", params.taskId);
    }
    if (params.date) {
      query.set("date", params.date);
    }
    if (params.limit) {
      query.set("limit", String(params.limit));
    }
    if (params.offset) {
      query.set("offset", String(params.offset));
    }
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<ExecutionPage>(`/api/executions${suffix}`);
  },
  getExecution: (id: string, taskId: string, date?: string) => {
    const query = new URLSearchParams({ taskId });
    if (date) {
      query.set("date", date);
    }
    return request<Execution>(`/api/executions/${id}?${query.toString()}`);
  },
  listShares: (taskId: string) => request<Share[]>(`/api/tasks/${taskId}/shares`),
  shareTask: (taskId: string, input: { userId?: string; email?: string; permission: Exclude<Permission, "owner"> }) =>
    request<Share>(`/api/tasks/${taskId}/shares`, {
      method: "POST",
      body: JSON.stringify(input)
    }),
  revokeShare: (taskId: string, userId: string) =>
    request<void>(`/api/tasks/${taskId}/shares/${userId}`, {
      method: "DELETE"
    })
};

async function getAuthHeaders(ensureGuest = false): Promise<Record<string, string>> {
  if (typeof window === "undefined") {
    return {};
  }
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  const fingerprint = await getGuestFingerprint(ensureGuest);
  return fingerprint ? { "X-Guest-Fingerprint": fingerprint } : {};
}

async function getGuestFingerprint(createIfMissing = false) {
  if (typeof window === "undefined") {
    return "";
  }
  const existing = window.localStorage.getItem(FINGERPRINT_V2_KEY) ?? window.localStorage.getItem(FINGERPRINT_KEY);
  if (existing) {
    window.localStorage.setItem(FINGERPRINT_V2_KEY, existing);
    return existing;
  }
  if (!createIfMissing) {
    return "";
  }

  const raw = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    navigator.hardwareConcurrency ?? "",
    Intl.DateTimeFormat().resolvedOptions().timeZone
  ].join("|");
  const fingerprint = await sha256(raw);
  window.localStorage.setItem(FINGERPRINT_V2_KEY, fingerprint);
  window.localStorage.setItem(FINGERPRINT_KEY, fingerprint);
  return fingerprint;
}

async function sha256(value: string) {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
