"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, Clock3, Loader2, LogIn, RefreshCcw, Share2, Sprout } from "lucide-react";
import { api, Execution, Permission, Share, Task, TaskInput, User } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { Select } from "@/components/ui/select";
import { Logo } from "./logo";
import { EmptyState, Metric } from "./dashboard/common";
import { emptyForm, taskScopeOptions, taskStatusOptions } from "./dashboard/constants";
import { HistoryPanel } from "./dashboard/history-panel";
import { SharePanel } from "./dashboard/share-panel";
import { TaskCard } from "./dashboard/task-card";
import { TaskForm } from "./dashboard/task-form";
import { UserMenu } from "./dashboard/user-menu";
import {
  ExecutionRange,
  ExecutionStatusScope,
  ExecutionTab,
  FormState,
  ShareFormState,
  StatusCodeScope,
  StatusScope,
  TaskScope
} from "./dashboard/types";
import {
  canEdit,
  executionDateRange,
  executionStatusCode,
  executionUrl,
  isExecutionInRange,
  matchesStatusCode,
  taskName,
  workspaceSubtitle,
  workspaceTitle
} from "./dashboard/utils";

export function Dashboard() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [historyExecutions, setHistoryExecutions] = useState<Execution[]>([]);
  const [historyNextOffset, setHistoryNextOffset] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [shares, setShares] = useState<Share[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [shareForm, setShareForm] = useState<ShareFormState>({ target: "", permission: "viewer" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sharingTaskId, setSharingTaskId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [selectedExecution, setSelectedExecution] = useState<Execution | null>(null);
  const [executionTab, setExecutionTab] = useState<ExecutionTab>("overview");
  const [historyTaskId, setHistoryTaskId] = useState("");
  const [taskScope, setTaskScope] = useState<TaskScope>("all");
  const [statusScope, setStatusScope] = useState<StatusScope>("all");
  const [executionStatusScope, setExecutionStatusScope] = useState<ExecutionStatusScope>("all");
  const [executionRange, setExecutionRange] = useState<ExecutionRange>("7d");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [expandedExecutionId, setExpandedExecutionId] = useState("");
  const [expandedTaskRunId, setExpandedTaskRunId] = useState("");
  const [logQuery, setLogQuery] = useState("");
  const [statusCodeScope, setStatusCodeScope] = useState<StatusCodeScope>("all");
  const [statusCodeExact, setStatusCodeExact] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const activeCount = useMemo(() => tasks.filter((task) => task.status === "active").length, [tasks]);
  const sharedCount = useMemo(() => tasks.filter((task) => task.accessLevel !== "owner").length, [tasks]);
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

  const visibleTasks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return tasks.filter((task) => {
      const inScope =
        taskScope === "all" ||
        (taskScope === "owned" && task.accessLevel === "owner") ||
        (taskScope === "shared" && task.accessLevel !== "owner");
      const inStatus = statusScope === "all" || task.status === statusScope;
      const text = [task.name, task.description, task.url, task.method, task.status].join(" ").toLowerCase();
      return inScope && inStatus && (!normalized || text.includes(normalized));
    });
  }, [query, statusScope, taskScope, tasks]);

  const successRate = useMemo(() => {
    if (executions.length === 0) {
      return "100%";
    }
    const succeeded = executions.filter((execution) => !execution.error).length;
    return `${Math.round((succeeded / executions.length) * 100)}%`;
  }, [executions]);

  const selectedTaskExecutions = useMemo(
    () => (selectedTask ? executions.filter((execution) => execution.taskId === selectedTask.id).slice(0, 10) : []),
    [executions, selectedTask]
  );

  const visibleExecutions = useMemo(() => {
    const normalized = logQuery.trim().toLowerCase();
    return historyExecutions.filter((execution) => {
      if (executionStatusScope === "success" && execution.error) {
        return false;
      }
      if (executionStatusScope === "failed" && !execution.error) {
        return false;
      }
      if (!matchesStatusCode(execution, statusCodeScope, statusCodeExact)) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      const searchable = [
        executionUrl(execution),
        execution.logId,
        execution.id,
        execution.error,
        String(executionStatusCode(execution))
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchable.includes(normalized);
    });
  }, [executionStatusScope, historyExecutions, logQuery, statusCodeExact, statusCodeScope]);

  useEffect(() => {
    void bootstrap();
    const timer = window.setInterval(() => void loadAll(false), 8000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [customEndDate, customStartDate, executionRange]);

  useEffect(() => {
    if (api.hasToken() || api.hasGuestFingerprint()) {
      void reloadHistory();
    }
  }, [historyTaskId, customEndDate, customStartDate, executionRange]);

  async function bootstrap() {
    try {
      if (api.hasToken() || api.hasGuestFingerprint()) {
        setCurrentUser(await api.me());
        await loadAll();
      } else {
        setLoading(false);
      }
    } catch {
      api.clearToken();
      setCurrentUser(null);
      setLoading(false);
    }
  }

  async function loadAll(showSpinner = true) {
    if (!api.hasToken() && !api.hasGuestFingerprint()) {
      if (showSpinner) {
        setTasks([]);
        setExecutions([]);
      }
      setLoading(false);
      return;
    }
    if (showSpinner) {
      setLoading(true);
    }
    try {
      const [nextTasks, nextExecutionPage] = await Promise.all([api.listTasks(), loadExecutionsPage({ limit: 50 })]);
      setTasks(nextTasks);
      setExecutions(nextExecutionPage.items);
      setHistoryExecutions(nextExecutionPage.items);
      setHistoryNextOffset(nextExecutionPage.nextOffset);
      setHistoryHasMore(nextExecutionPage.hasMore);
      if (selectedTaskId && !nextTasks.some((task) => task.id === selectedTaskId)) {
        setSelectedTaskId("");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load data");
    } finally {
      setLoading(false);
    }
  }

  async function loadExecutionsPage({ offset = 0, limit = 50 }: { offset?: number; limit?: number } = {}) {
    const range = executionDateRange(executionRange, customStartDate, customEndDate);
    const page = await api.listExecutions({ taskId: historyTaskId || undefined, limit, offset });
    if (!range) {
      return page;
    }
    return {
      ...page,
      items: page.items
        .filter((execution) => isExecutionInRange(execution, range.start, range.end))
        .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime())
    };
  }

  async function reloadHistory() {
    setHistoryLoadingMore(true);
    try {
      const page = await loadExecutionsPage({ offset: 0, limit: 50 });
      setHistoryExecutions(page.items);
      setHistoryNextOffset(page.nextOffset);
      setHistoryHasMore(page.hasMore);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load execution history");
    } finally {
      setHistoryLoadingMore(false);
    }
  }

  async function loadMoreHistory() {
    if (historyLoadingMore || !historyHasMore) {
      return;
    }
    setHistoryLoadingMore(true);
    try {
      const page = await loadExecutionsPage({ offset: historyNextOffset, limit: 50 });
      setHistoryExecutions((current) => [...current, ...page.items]);
      setHistoryNextOffset(page.nextOffset);
      setHistoryHasMore(page.hasMore);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load more execution history");
    } finally {
      setHistoryLoadingMore(false);
    }
  }

  async function logout() {
    api.clearToken();
    setCurrentUser(null);
    setTasks([]);
    setExecutions([]);
    setSelectedTaskId("");
    setSelectedExecution(null);
    setEditingId(null);
    setMessage("Signed out.");
    if (api.hasGuestFingerprint()) {
      await bootstrap();
    }
  }

  function parseInput(): TaskInput {
    let headers: Record<string, string> | undefined;
    if (form.headers.trim()) {
      headers = JSON.parse(form.headers);
    }
    return {
      name: form.name,
      description: form.description,
      scheduleType: form.scheduleType,
      intervalSeconds: form.scheduleType === "interval" ? Number(form.intervalSeconds) : undefined,
      dailyTime: form.scheduleType === "daily" ? form.dailyTime : undefined,
      method: form.method,
      url: form.url,
      headers,
      body: form.body,
      timeoutSeconds: Number(form.timeoutSeconds)
    };
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const input = parseInput();
      if (editingId) {
        await api.updateTask(editingId, input);
        setMessage("Task updated.");
      } else {
        await api.createTask(input);
        if (!currentUser || currentUser.type !== "member") {
          setCurrentUser(await api.me());
        }
        setMessage("Task created.");
      }
      setForm(emptyForm);
      setEditingId(null);
      setSelectedExecution(null);
      await loadAll(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save task");
    } finally {
      setBusy(false);
    }
  }

  function editTask(task: Task) {
    if (!canEdit(task.accessLevel)) {
      setMessage("Viewer access can only inspect this task.");
      return;
    }
    setEditingId(task.id);
    setForm({
      name: task.name,
      description: task.description,
      scheduleType: task.scheduleType,
      intervalSeconds: String(task.intervalSeconds ?? 300),
      dailyTime: task.dailyTime ?? "09:00",
      method: task.method,
      url: task.url,
      headers: JSON.stringify(task.headers ?? {}, null, 2),
      body: task.body ?? "",
      timeoutSeconds: String(task.timeoutSeconds ?? 10)
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(success);
      await loadAll(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function openShare(task: Task) {
    setSharingTaskId(task.id);
    setShareForm({ target: "", permission: "viewer" });
    try {
      setShares(await api.listShares(task.id));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load shares");
    }
  }

  async function submitShare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sharingTaskId) {
      return;
    }
    await perform(
      () =>
        api.shareTask(sharingTaskId, {
          email: shareForm.target.includes("@") ? shareForm.target : undefined,
          userId: shareForm.target.includes("@") ? undefined : shareForm.target,
          permission: shareForm.permission
        }),
      "Task shared."
    );
    setShares(await api.listShares(sharingTaskId));
    setShareForm({ target: "", permission: "viewer" });
  }

  async function inspectExecution(execution: Execution) {
    setExecutionTab("overview");
    try {
      const date = execution.finishedAt.slice(0, 10);
      setSelectedExecution(await api.getExecution(execution.id, execution.taskId, date));
    } catch {
      setSelectedExecution(execution);
    }
  }

  async function toggleHistoryExecution(execution: Execution) {
    if (expandedExecutionId === execution.id) {
      setExpandedExecutionId("");
      return;
    }
    setExpandedExecutionId(execution.id);
    await inspectExecution(execution);
  }

  async function toggleTaskRun(execution: Execution) {
    if (expandedTaskRunId === execution.id) {
      setExpandedTaskRunId("");
      return;
    }
    setExpandedTaskRunId(execution.id);
    await inspectExecution(execution);
  }

  function selectTask(taskID: string) {
    setSelectedTaskId((current) => (current === taskID ? "" : taskID));
    setSelectedExecution(null);
    setExpandedTaskRunId("");
    setExecutionTab("overview");
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Logo />
          <div className="min-w-0">
            <p className="mb-1 text-xs font-extrabold uppercase text-clay">TerraTick</p>
            <h1 className="font-serif text-4xl font-semibold leading-none text-soil sm:text-5xl">Scheduled calls, naturally tended.</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {currentUser?.type === "member" ? (
            <UserMenu user={currentUser} onLogout={() => void logout()} />
          ) : (
            <Link
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-soil/15 bg-paper/80 px-4 text-sm font-bold text-soil shadow-soft transition hover:bg-cream/70"
              href="/login"
            >
              <LogIn size={17} />
              Sign in
            </Link>
          )}
          <Button className="size-12" variant="icon" onClick={() => void loadAll()} aria-label="Refresh tasks" title="Refresh">
            <RefreshCcw className={loading ? "spin" : ""} size={23} strokeWidth={2.4} />
          </Button>
        </div>
      </header>

      <Card className="mb-5 grid gap-4 p-4 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="mb-1 text-xs font-extrabold uppercase text-clay">Identity</p>
          <h2 className="font-serif text-2xl font-semibold text-soil">{workspaceTitle(currentUser)}</h2>
          <p className="mt-1 max-w-full truncate text-sm font-bold text-soil-soft">{workspaceSubtitle(currentUser)}</p>
        </div>
        <Badge tone={currentUser?.type === "member" ? "moss" : currentUser?.type === "guest" ? "clay" : "neutral"}>
          {currentUser?.type === "member" ? "Member" : currentUser?.type === "guest" ? "Browser Guest" : "Local"}
        </Badge>
      </Card>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={<Sprout size={20} />} label="Tasks" value={String(tasks.length)} />
        <Metric icon={<Share2 size={20} />} label="Shared" value={String(sharedCount)} />
        <Metric icon={<Activity size={20} />} label="Active" value={String(activeCount)} />
        <Metric icon={<Clock3 size={20} />} label="Reliability" value={successRate} />
      </section>

      {message ? <div className="mb-5 rounded-lg border border-clay/20 bg-terracotta/15 px-4 py-3 text-sm font-bold text-soil">{message}</div> : null}

      <section className="grid gap-5 lg:grid-cols-[390px_1fr]">
        <TaskForm
          busy={busy}
          editingId={editingId}
          form={form}
          setForm={setForm}
          onSubmit={onSubmit}
          onCancelEdit={() => {
            setEditingId(null);
            setForm(emptyForm);
          }}
        />

        <Card className="h-[760px] p-4">
          <div className="grid h-full grid-rows-[auto_auto_1fr_auto] gap-4">
            <SectionTitle eyebrow="Canopy" title="Tasks" action={loading ? <Loader2 className="spin text-soil-soft" size={20} /> : null} />
            <div className="grid gap-3 xl:grid-cols-[1fr_150px_160px]">
              <div className="flex min-h-10 items-center gap-2 rounded-lg border border-soil/15 bg-paper/85 px-3">
                <Input
                  className="border-0 bg-transparent p-0 shadow-none focus:ring-0"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tasks"
                />
              </div>
              <Select value={taskScope} options={taskScopeOptions} onValueChange={(value) => setTaskScope(value as TaskScope)} />
              <Select value={statusScope} options={taskStatusOptions} onValueChange={(value) => setStatusScope(value as StatusScope)} />
            </div>

            <div className="grid content-start gap-3 overflow-y-auto pr-1">
              {visibleTasks.length === 0 ? (
                <EmptyState text={tasks.length === 0 ? "No scheduled tasks yet." : "No tasks match this view."} />
              ) : (
                visibleTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    expanded={selectedTaskId === task.id}
                    executions={selectedTaskId === task.id ? selectedTaskExecutions : []}
                    selectedExecution={selectedExecution?.taskId === task.id ? selectedExecution : null}
                    executionTab={executionTab}
                    expandedRunId={expandedTaskRunId}
                    onExecutionTabChange={setExecutionTab}
                    onSelect={() => selectTask(task.id)}
                    onEdit={() => editTask(task)}
                    onRun={() => perform(() => api.runTask(task.id), "Task ran.")}
                    onToggleStatus={() =>
                      perform(
                        () => api.setTaskStatus(task.id, task.status === "active" ? "paused" : "active"),
                        task.status === "active" ? "Task paused." : "Task resumed."
                      )
                    }
                    onShare={() => void openShare(task)}
                    onDelete={() => perform(() => api.deleteTask(task.id), "Task removed.")}
                    onToggleRun={(execution) => void toggleTaskRun(execution)}
                  />
                ))
              )}
            </div>

            {sharingTaskId ? (
              <SharePanel
                taskName={taskName(tasks, sharingTaskId)}
                shareForm={shareForm}
                shares={shares}
                onChange={setShareForm}
                onClose={() => setSharingTaskId("")}
                onSubmit={submitShare}
                onRevoke={(userId) =>
                  perform(() => api.revokeShare(sharingTaskId, userId), "Share revoked.").then(() => api.listShares(sharingTaskId).then(setShares))
                }
              />
            ) : null}
          </div>
        </Card>
      </section>

      <HistoryPanel
        tasks={tasks}
        executions={visibleExecutions}
        historyTaskId={historyTaskId}
        executionStatusScope={executionStatusScope}
        executionRange={executionRange}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        logQuery={logQuery}
        statusCodeScope={statusCodeScope}
        statusCodeExact={statusCodeExact}
        expandedExecutionId={expandedExecutionId}
        selectedExecution={selectedExecution}
        executionTab={executionTab}
        onHistoryTaskChange={setHistoryTaskId}
        onResultChange={setExecutionStatusScope}
        onRangeChange={setExecutionRange}
        onCustomStartChange={setCustomStartDate}
        onCustomEndChange={setCustomEndDate}
        onLogQueryChange={setLogQuery}
        onStatusCodeScopeChange={setStatusCodeScope}
        onStatusCodeExactChange={setStatusCodeExact}
        hasMore={historyHasMore}
        loadingMore={historyLoadingMore}
        onApply={() => void reloadHistory()}
        onLoadMore={() => void loadMoreHistory()}
        onToggleExecution={(execution) => void toggleHistoryExecution(execution)}
        onTabChange={setExecutionTab}
      />
    </main>
  );
}
