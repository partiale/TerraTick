"use client";

import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function parseDate(value: string) {
  if (!value) {
    return null;
  }
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date);
}

export function DatePicker({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const selected = parseDate(value);
  const [viewDate, setViewDate] = useState(() => selected ?? new Date());
  const days = useMemo(() => monthDays(viewDate), [viewDate]);

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button className="w-full justify-start px-3" type="button" variant="secondary">
          <CalendarDays size={16} />
          <span className={cn("truncate", !value && "text-soil-soft")}>{value || placeholder}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          className="z-50 w-72 rounded-lg border border-soil/15 bg-paper p-3 text-soil shadow-soft outline-none"
          sideOffset={8}
        >
          <div className="mb-3 flex items-center justify-between">
            <Button
              aria-label="Previous month"
              size="icon"
              type="button"
              variant="ghost"
              onClick={() => setViewDate(addMonths(viewDate, -1))}
            >
              <ChevronLeft size={17} />
            </Button>
            <strong className="text-sm font-extrabold">{monthLabel(viewDate)}</strong>
            <Button
              aria-label="Next month"
              size="icon"
              type="button"
              variant="ghost"
              onClick={() => setViewDate(addMonths(viewDate, 1))}
            >
              <ChevronRight size={17} />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-extrabold text-soil-soft">
            {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
              <span key={`${day}-${index}`}>{day}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1">
            {days.map((day, index) =>
              day ? (
                <Popover.Close asChild key={day.toISOString()}>
                  <button
                    className={cn(
                      "grid size-9 place-items-center rounded-md text-sm font-bold transition hover:bg-cream",
                      value === formatDateInput(day) && "bg-moss text-paper hover:bg-moss"
                    )}
                    type="button"
                    onClick={() => onChange(formatDateInput(day))}
                  >
                    {day.getDate()}
                  </button>
                </Popover.Close>
              ) : (
                <span key={`empty-${index}`} />
              )
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function monthDays(date: Date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const days: Array<Date | null> = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= last.getDate(); day += 1) {
    days.push(new Date(date.getFullYear(), date.getMonth(), day));
  }
  return days;
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}
