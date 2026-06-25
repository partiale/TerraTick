"use client";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Execution } from "@/lib/api";
import { CopyBlock, Detail } from "./common";
import { ExecutionTab } from "./types";
import { executionStatusCode, formatDate } from "./utils";

export function ExecutionInspector({
  execution,
  activeTab,
  onTabChange
}: {
  execution: Execution | null;
  activeTab: ExecutionTab;
  onTabChange: (tab: ExecutionTab) => void;
}) {
  if (!execution) {
    return (
      <p className="rounded-lg border border-soil/10 bg-paper/65 p-3 text-sm font-bold text-soil-soft">
        Select a run to inspect request and response details.
      </p>
    );
  }

  return (
    <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as ExecutionTab)}>
      <TabsList className="flex flex-wrap">
        {(["overview", "request", "response", "history"] as ExecutionTab[]).map((tab) => (
          <TabsTrigger value={tab} key={tab}>
            {tab}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Detail label="Log ID" value={execution.logId || execution.id} />
          <Detail label="Status" value={execution.error || `HTTP ${executionStatusCode(execution)}`} />
          <Detail label="Duration" value={`${execution.durationMs}ms`} />
          <Detail label="Started" value={formatDate(execution.startedAt)} />
          <Detail label="Finished" value={formatDate(execution.finishedAt)} />
        </div>
      </TabsContent>
      <TabsContent value="request">
        <div className="grid gap-3">
          <Detail label="Request URL" value={execution.request?.url || "-"} wide />
          <CopyBlock title="Request headers" value={JSON.stringify(execution.request?.headers ?? {}, null, 2)} />
          <CopyBlock title="Request body" value={execution.request?.body || "(empty)"} />
        </div>
      </TabsContent>
      <TabsContent value="response">
        <div className="grid gap-3">
          <Detail label="Response status" value={`HTTP ${executionStatusCode(execution)}`} wide />
          {execution.response?.bodyTruncated ? <Badge tone="clay">Body truncated</Badge> : null}
          <CopyBlock title="Response headers" value={JSON.stringify(execution.response?.headers ?? {}, null, 2)} />
          <CopyBlock title="Response body" value={execution.response?.body || execution.responseBody || "(empty)"} />
        </div>
      </TabsContent>
      <TabsContent value="history">
        <CopyBlock title="Execution JSON" value={JSON.stringify(execution, null, 2)} />
      </TabsContent>
    </Tabs>
  );
}
