"use client";

import { ChevronDown, ChevronRight, Edit3, Eye, Pause, Play, Send, Share2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { CopyBlock, Detail } from "./common";
import { ExecutionInspector } from "./execution-inspector";
import { TaskCardProps } from "./types";
import { canEdit, executionStatusCode, formatDate, formatSchedule, permissionLabel } from "./utils";

export function TaskCard(props: TaskCardProps) {
  const {
    task,
    expanded,
    executions,
    selectedExecution,
    executionTab,
    expandedRunId,
    onExecutionTabChange,
    onSelect,
    onEdit,
    onRun,
    onToggleStatus,
    onShare,
    onDelete,
    onToggleRun
  } = props;

  return (
    <article className={cn("rounded-lg border bg-paper/70 transition", expanded ? "border-moss/40 shadow-soft" : "border-soil/12")}>
      <div className="grid gap-3 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <button className="group flex min-w-0 items-start gap-2 text-left" type="button" onClick={onSelect}>
            {expanded ? <ChevronDown className="mt-1 text-moss" size={18} /> : <ChevronRight className="mt-1 text-soil-soft" size={18} />}
            <span className="min-w-0">
              <span className="block truncate text-lg font-extrabold text-soil group-hover:text-moss">{task.name}</span>
              <span className="mt-1 block break-all text-sm font-semibold text-soil-soft">{task.description || task.url}</span>
            </span>
          </button>
          <div className="flex flex-wrap gap-2">
            <Badge tone={task.status === "active" ? "success" : "neutral"}>{task.status}</Badge>
            <Badge tone="clay">{permissionLabel(task.accessLevel)}</Badge>
          </div>
        </div>
        <div className="grid gap-2 text-sm font-bold text-soil-soft sm:grid-cols-3">
          <span>{task.method}</span>
          <span>{formatSchedule(task)}</span>
          <span>Next {formatDate(task.nextRunAt)}</span>
        </div>
        {task.lastError ? <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-bold text-danger">{task.lastError}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onSelect}>
            <Eye size={16} />
            Details
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onEdit} disabled={!canEdit(task.accessLevel)}>
            <Edit3 size={16} />
            Edit
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onRun} disabled={!canEdit(task.accessLevel)}>
            <Send size={16} />
            Run
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onToggleStatus} disabled={!canEdit(task.accessLevel)}>
            {task.status === "active" ? <Pause size={16} /> : <Play size={16} />}
            {task.status === "active" ? "Pause" : "Resume"}
          </Button>
          {task.accessLevel === "owner" ? (
            <>
              <Button type="button" variant="secondary" size="sm" onClick={onShare}>
                <Share2 size={16} />
                Share
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={onDelete}>
                <Trash2 size={16} />
                Delete
              </Button>
            </>
          ) : null}
        </div>
      </div>
      {expanded ? (
        <ExpandedTaskDetails
          task={task}
          executions={executions}
          selectedExecution={selectedExecution}
          executionTab={executionTab}
          expandedRunId={expandedRunId}
          onExecutionTabChange={onExecutionTabChange}
          onToggleRun={onToggleRun}
        />
      ) : null}
    </article>
  );
}

function ExpandedTaskDetails({
  task,
  executions,
  selectedExecution,
  executionTab,
  expandedRunId,
  onExecutionTabChange,
  onToggleRun
}: Omit<TaskCardProps, "expanded" | "onSelect" | "onEdit" | "onRun" | "onToggleStatus" | "onShare" | "onDelete">) {
  return (
    <div className="border-t border-soil/10 bg-cream/25 p-4">
      <Tabs defaultValue="request">
        <TabsList>
          <TabsTrigger value="request">Request</TabsTrigger>
          <TabsTrigger value="runs">Runs</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="request">
          <div className="grid max-h-[420px] gap-3 overflow-y-auto pr-1 md:grid-cols-2">
            <Detail label="Endpoint" value={task.url} wide />
            <Detail label="Method" value={task.method} />
            <CopyBlock title="Headers" value={JSON.stringify(task.headers ?? {}, null, 2)} />
            <CopyBlock title="Body" value={task.body || "(empty)"} />
          </div>
        </TabsContent>
        <TabsContent value="runs">
          <div className="grid max-h-[460px] gap-2 overflow-y-auto pr-1">
            {executions.length === 0 ? <p className="text-sm font-bold text-soil-soft">No runs yet.</p> : null}
            {executions.map((execution) => (
              <article className="overflow-hidden rounded-lg border border-soil/10 bg-paper/70" key={execution.id}>
                <button
                  className="grid w-full gap-2 p-3 text-left text-sm font-bold text-soil transition hover:border-moss/35 sm:grid-cols-[auto_1fr_auto_auto]"
                  onClick={() => onToggleRun(execution)}
                  type="button"
                >
                  <span className={cn("mt-1 size-2 rounded-full", execution.error ? "bg-danger" : "bg-moss")} />
                  <span className="min-w-0">
                    <span className="block truncate">{execution.error || `HTTP ${executionStatusCode(execution)}`}</span>
                    <span className="block truncate text-xs text-soil-soft">{execution.logId || execution.id}</span>
                  </span>
                  <span className="text-soil-soft">{formatDate(execution.finishedAt)}</span>
                  {expandedRunId === execution.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
                {expandedRunId === execution.id ? (
                  <div className="border-t border-soil/10 bg-cream/25 p-3">
                    <ExecutionInspector
                      execution={selectedExecution?.id === execution.id ? selectedExecution : execution}
                      activeTab={executionTab}
                      onTabChange={onExecutionTabChange}
                    />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="settings">
          <div className="grid max-h-[420px] gap-3 overflow-y-auto pr-1 md:grid-cols-2">
            <Detail label="Schedule" value={formatSchedule(task)} />
            <Detail label="Timeout" value={`${task.timeoutSeconds}s`} />
            <Detail label="Created" value={formatDate(task.createdAt)} />
            <Detail label="Updated" value={formatDate(task.updatedAt)} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
