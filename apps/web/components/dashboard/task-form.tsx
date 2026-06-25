"use client";

import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Select } from "@/components/ui/select";
import { HttpMethod, ScheduleType } from "@/lib/api";
import { methodOptions, scheduleOptions } from "./constants";
import { TaskFormProps } from "./types";

export function TaskForm({ busy, editingId, form, setForm, onSubmit, onCancelEdit }: TaskFormProps) {
  return (
    <Card className="h-[760px] overflow-hidden p-4">
      <form className="grid h-full grid-rows-[auto_1fr] gap-4" onSubmit={onSubmit}>
        <SectionTitle
          eyebrow={editingId ? "Cultivate" : "Plant"}
          title={editingId ? "Edit Task" : "New Task"}
          action={
            <Button disabled={busy}>
              {busy ? <Loader2 className="spin" size={18} /> : <Plus size={18} />}
              {editingId ? "Save" : "Create"}
            </Button>
          }
        />

        <div className="grid content-start gap-4 overflow-y-auto pr-1">
          <Field label="Name">
            <Input
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Webhook health bloom"
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Calls a partner endpoint every morning."
              rows={3}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Schedule">
              <Select
                value={form.scheduleType}
                options={scheduleOptions}
                onValueChange={(value) => setForm({ ...form, scheduleType: value as ScheduleType })}
              />
            </Field>
            {form.scheduleType === "interval" ? (
              <Field label="Every seconds">
                <Input
                  type="number"
                  min="10"
                  value={form.intervalSeconds}
                  onChange={(event) => setForm({ ...form, intervalSeconds: event.target.value })}
                />
              </Field>
            ) : (
              <Field label="UTC time">
                <Input
                  type="time"
                  value={form.dailyTime}
                  onChange={(event) => setForm({ ...form, dailyTime: event.target.value })}
                />
              </Field>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Method">
              <Select
                value={form.method}
                options={methodOptions}
                onValueChange={(value) => setForm({ ...form, method: value as HttpMethod })}
              />
            </Field>
            <Field label="Timeout">
              <Input
                type="number"
                min="1"
                max="60"
                value={form.timeoutSeconds}
                onChange={(event) => setForm({ ...form, timeoutSeconds: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Endpoint URL">
            <Input
              required
              type="url"
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              placeholder="https://api.example.com/harvest"
            />
          </Field>
          <Field label="Headers JSON">
            <Textarea
              value={form.headers}
              onChange={(event) => setForm({ ...form, headers: event.target.value })}
              rows={4}
              spellCheck={false}
            />
          </Field>
          <Field label="Body">
            <Textarea
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              rows={5}
              spellCheck={false}
            />
          </Field>
          {editingId ? (
            <Button type="button" variant="secondary" onClick={onCancelEdit}>
              Cancel edit
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
