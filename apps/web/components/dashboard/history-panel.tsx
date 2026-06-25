"use client";

import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/calendar";
import { Input } from "@/components/ui/form";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Execution, Task } from "@/lib/api";
import { EmptyState } from "./common";
import { ExecutionInspector } from "./execution-inspector";
import { rangeOptions, resultOptions, statusCodeOptions } from "./constants";
import { ExecutionRange, ExecutionStatusScope, ExecutionTab, StatusCodeScope } from "./types";
import { executionStatusCode, formatDate, taskName } from "./utils";

export function HistoryPanel({
  tasks,
  executions,
  historyTaskId,
  executionStatusScope,
  executionRange,
  customStartDate,
  customEndDate,
  logQuery,
  statusCodeScope,
  statusCodeExact,
  expandedExecutionId,
  selectedExecution,
  executionTab,
  onHistoryTaskChange,
  onResultChange,
  onRangeChange,
  onCustomStartChange,
  onCustomEndChange,
  onLogQueryChange,
  onStatusCodeScopeChange,
  onStatusCodeExactChange,
  onApply,
  onLoadMore,
  hasMore,
  loadingMore,
  onToggleExecution,
  onTabChange
}: {
  tasks: Task[];
  executions: Execution[];
  historyTaskId: string;
  executionStatusScope: ExecutionStatusScope;
  executionRange: ExecutionRange;
  customStartDate: string;
  customEndDate: string;
  logQuery: string;
  statusCodeScope: StatusCodeScope;
  statusCodeExact: string;
  expandedExecutionId: string;
  selectedExecution: Execution | null;
  executionTab: ExecutionTab;
  onHistoryTaskChange: (value: string) => void;
  onResultChange: (value: ExecutionStatusScope) => void;
  onRangeChange: (value: ExecutionRange) => void;
  onCustomStartChange: (value: string) => void;
  onCustomEndChange: (value: string) => void;
  onLogQueryChange: (value: string) => void;
  onStatusCodeScopeChange: (value: StatusCodeScope) => void;
  onStatusCodeExactChange: (value: string) => void;
  onApply: () => void;
  onLoadMore: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onToggleExecution: (execution: Execution) => void;
  onTabChange: (tab: ExecutionTab) => void;
}) {
  const taskOptions = [{ value: "all", label: "All tasks" }, ...tasks.map((task) => ({ value: task.id, label: task.name }))];

  return (
    <Card className="mt-5 h-[760px] p-4">
      <div className="grid h-full grid-rows-[auto_auto_1fr] gap-4">
        <SectionTitle
          eyebrow="Rings"
          title="Execution History"
          action={
            <Select className="w-52" value={historyTaskId || "all"} options={taskOptions} onValueChange={(value) => onHistoryTaskChange(value === "all" ? "" : value)} />
          }
        />
        <div className="grid gap-3 xl:grid-cols-[160px_160px_1fr_160px_120px_auto]">
          <Select value={executionStatusScope} options={resultOptions} onValueChange={(value) => onResultChange(value as ExecutionStatusScope)} />
          <Select value={executionRange} options={rangeOptions} onValueChange={(value) => onRangeChange(value as ExecutionRange)} />
          <div className="flex min-h-10 items-center gap-2 rounded-lg border border-soil/15 bg-paper/85 px-3">
            <Search size={17} className="text-soil-soft" />
            <input
              className="w-full bg-transparent text-sm font-bold text-soil outline-none placeholder:text-soil-soft/60"
              value={logQuery}
              onChange={(event) => onLogQueryChange(event.target.value)}
              placeholder="Search URL path, log ID, error"
            />
          </div>
          <Select value={statusCodeScope} options={statusCodeOptions} onValueChange={(value) => onStatusCodeScopeChange(value as StatusCodeScope)} />
          {statusCodeScope === "custom" ? (
            <Input value={statusCodeExact} onChange={(event) => onStatusCodeExactChange(event.target.value)} placeholder="200" inputMode="numeric" />
          ) : (
            <div />
          )}
          <Button variant="secondary" onClick={onApply}>
            Apply
          </Button>
        </div>
        {executionRange === "custom" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <DatePicker value={customStartDate} onChange={onCustomStartChange} placeholder="Start date" />
            <DatePicker value={customEndDate} onChange={onCustomEndChange} placeholder="End date" />
          </div>
        ) : null}
        <div
          className="grid content-start gap-2 overflow-y-auto pr-1"
          onScroll={(event) => {
            const target = event.currentTarget;
            if (target.scrollTop + target.clientHeight >= target.scrollHeight - 80 && hasMore && !loadingMore) {
              onLoadMore();
            }
          }}
        >
          {executions.map((execution) => (
            <ExecutionRow
              key={execution.id}
              execution={execution}
              taskName={taskName(tasks, execution.taskId)}
              expanded={expandedExecutionId === execution.id}
              detail={selectedExecution?.id === execution.id ? selectedExecution : execution}
              tab={executionTab}
              onTabChange={onTabChange}
              onToggle={() => onToggleExecution(execution)}
            />
          ))}
          {executions.length === 0 ? <EmptyState text="No executions match this query." /> : null}
          {loadingMore ? <p className="py-3 text-center text-sm font-bold text-soil-soft">Loading more history...</p> : null}
          {!loadingMore && hasMore ? (
            <Button className="mx-auto my-2" type="button" variant="secondary" onClick={onLoadMore}>
              Load more
            </Button>
          ) : null}
          {!loadingMore && executions.length > 0 && !hasMore ? (
            <p className="py-3 text-center text-xs font-extrabold uppercase text-soil-soft">End of history</p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function ExecutionRow({
  execution,
  taskName,
  expanded,
  detail,
  tab,
  onTabChange,
  onToggle
}: {
  execution: Execution;
  taskName: string;
  expanded: boolean;
  detail: Execution;
  tab: ExecutionTab;
  onTabChange: (tab: ExecutionTab) => void;
  onToggle: () => void;
}) {
  return (
    <article className="rounded-lg border border-soil/12 bg-paper/70">
      <button
        className="grid w-full gap-3 p-3 text-left text-sm font-bold text-soil transition hover:bg-cream/35 sm:grid-cols-[auto_1fr_auto_auto_auto]"
        onClick={onToggle}
        type="button"
      >
        <span className={cn("mt-2 size-2 rounded-full", execution.error ? "bg-danger" : "bg-moss")} />
        <span className="min-w-0">
          <span className="block truncate font-extrabold">{taskName}</span>
          <span className="block truncate text-soil-soft">{execution.request?.url || execution.error || `HTTP ${executionStatusCode(execution)}`}</span>
          <span className="block truncate text-xs text-clay">{execution.logId || execution.id}</span>
        </span>
        <span className="text-soil-soft">HTTP {executionStatusCode(execution) || "-"}</span>
        <span className="text-soil-soft">{formatDate(execution.finishedAt)}</span>
        <span className="inline-flex items-center gap-1 text-moss">
          {expanded ? "Hide" : "View"}
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
      </button>
      {expanded ? (
        <div className="border-t border-soil/10 bg-cream/25 p-4">
          <ExecutionInspector execution={detail} activeTab={tab} onTabChange={onTabChange} />
        </div>
      ) : null}
    </article>
  );
}