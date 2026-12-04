import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "glass-input h-12 w-full rounded-xl border px-4 text-sm text-foreground placeholder:text-muted/60 aria-[invalid=true]:border-red-500/70 aria-[invalid=true]:focus-visible:ring-red-500/20 disabled:cursor-not-allowed disabled:opacity-55",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
