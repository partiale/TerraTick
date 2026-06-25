import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "neutral",
  className
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "danger" | "moss" | "clay";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-extrabold",
        tone === "neutral" && "border-soil/15 bg-cream/45 text-soil-soft",
        tone === "success" && "border-moss/20 bg-moss/12 text-moss",
        tone === "danger" && "border-danger/20 bg-danger/10 text-danger",
        tone === "moss" && "border-moss/25 bg-sage/25 text-moss",
        tone === "clay" && "border-clay/25 bg-terracotta/15 text-clay",
        className
      )}
    >
      {children}
    </span>
  );
}
