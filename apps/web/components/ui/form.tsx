import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "min-h-10 w-full rounded-lg border border-soil/15 bg-paper/85 px-3 py-2 text-sm text-soil shadow-inner-soft outline-none transition placeholder:text-soil-soft/55 focus:border-moss/60 focus:ring-2 focus:ring-moss/20";

export function Field({
  label,
  className,
  children
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("grid gap-2 text-sm font-bold text-soil", className)}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input className={cn(control, className)} ref={ref} {...props} />
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => <textarea className={cn(control, "min-h-24 resize-y", className)} ref={ref} {...props} />
);
Textarea.displayName = "Textarea";
