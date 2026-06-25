"use client";

import { Share2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Select } from "@/components/ui/select";
import { permissionOptions } from "./constants";
import { SharePanelProps } from "./types";

export function SharePanel({ taskName, shareForm, shares, onChange, onClose, onSubmit, onRevoke }: SharePanelProps) {
  return (
    <div className="mt-4 rounded-lg border border-soil/12 bg-cream/30 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-extrabold uppercase text-clay">Share</p>
          <h2 className="font-serif text-2xl font-semibold leading-tight text-soil">{taskName}</h2>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <form className="mt-4 grid gap-3 md:grid-cols-[1fr_150px_auto]" onSubmit={onSubmit}>
        <Input
          required
          value={shareForm.target}
          onChange={(event) => onChange({ ...shareForm, target: event.target.value })}
          placeholder="User ID or member email"
        />
        <Select
          value={shareForm.permission}
          options={permissionOptions}
          onValueChange={(value) => onChange({ ...shareForm, permission: value as "viewer" | "editor" })}
        />
        <Button>
          <Share2 size={17} />
          Share
        </Button>
      </form>
      <div className="mt-4 grid max-h-56 gap-2 overflow-y-auto pr-1">
        {shares.map((share) => (
          <div className="grid items-center gap-2 rounded-lg border border-soil/10 bg-paper/70 p-3 text-sm font-bold md:grid-cols-[1fr_auto_auto]" key={share.id}>
            <span className="truncate">{share.userId}</span>
            <Badge tone={share.permission === "editor" ? "moss" : "neutral"}>{share.permission}</Badge>
            <Button type="button" variant="danger" size="icon" onClick={() => onRevoke(share.userId)} aria-label="Revoke share">
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
        {shares.length === 0 ? <p className="text-sm font-bold text-soil-soft">No shared users yet.</p> : null}
      </div>
    </div>
  );
}
