import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-lg border border-soil/15 bg-paper/80 shadow-soft backdrop-blur-xl", className)}
      {...props}
    />
  );
}

export function SectionTitle({
  eyebrow,
  title,
  action,
  className
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-xs font-extrabold uppercase text-clay">{eyebrow}</p> : null}
        <h2 className="font-serif text-2xl font-semibold leading-tight text-soil">{title}</h2>
      </div>
      {action}
    </div>
  );
}
