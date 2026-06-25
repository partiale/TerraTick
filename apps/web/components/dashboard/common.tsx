"use client";

import { Copy, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="grid min-h-20 grid-cols-[auto_1fr_auto] items-center gap-3 p-4">
      <span className="text-moss">{icon}</span>
      <span className="text-sm font-extrabold text-soil-soft">{label}</span>
      <strong className="font-serif text-3xl font-semibold text-soil">{value}</strong>
    </Card>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="grid min-h-32 place-items-center rounded-lg border border-dashed border-soil/18 bg-cream/25 p-6 text-center">
      <div>
        <Sprout className="mx-auto mb-2 text-moss" size={28} />
        <p className="text-sm font-bold text-soil-soft">{text}</p>
      </div>
    </div>
  );
}

export function Detail({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("rounded-lg border border-soil/10 bg-paper/70 p-3", wide && "md:col-span-2")}>
      <span className="block text-xs font-extrabold uppercase text-clay">{label}</span>
      <strong className="mt-1 block break-words text-sm font-bold text-soil">{value}</strong>
    </div>
  );
}

export function CopyBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-soil/10 bg-paper/70">
      <div className="flex items-center justify-between gap-3 border-b border-soil/10 px-3 py-2">
        <span className="text-xs font-extrabold uppercase text-clay">{title}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => void navigator.clipboard.writeText(value)}>
          <Copy size={15} />
          Copy
        </Button>
      </div>
      <pre className="max-h-72 overflow-auto p-3 text-xs font-semibold leading-relaxed text-soil">{value}</pre>
    </div>
  );
}
