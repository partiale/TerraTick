import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold transition disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss/40",
  {
    variants: {
      variant: {
        primary: "bg-soil text-paper shadow-soft hover:bg-soil-soft",
        secondary: "border border-soil/15 bg-paper/80 text-soil hover:bg-cream/70",
        ghost: "text-soil hover:bg-cream/60",
        danger: "border border-danger/20 bg-danger/10 text-danger hover:bg-danger/15",
        icon: "size-10 border border-soil/15 bg-paper/80 p-0 text-soil hover:bg-cream/70"
      },
      size: {
        default: "min-h-10 px-4",
        sm: "min-h-8 px-3 text-xs",
        icon: "size-10 p-0"
      }
    },
    defaultVariants: {
      variant: "primary",
      size: "default"
    }
  }
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
  )
);
Button.displayName = "Button";

export { buttonVariants };
