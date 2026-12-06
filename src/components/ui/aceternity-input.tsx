
"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AceternityInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const AceternityInput = React.forwardRef<
  HTMLInputElement,
  AceternityInputProps
>(({ className, label, error, id, disabled, ...props }, ref) => {
  const [focused, setFocused] = React.useState(false);

  const inputId = id ?? React.useId();

  return (
    <div className="w-full space-y-2">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-white/75"
        >
          {label}
        </label>
      )}

      <motion.div
        animate={{
          borderColor: error
            ? "rgba(248, 113, 113, 0.6)"
            : focused
              ? "rgba(255, 255, 255, 0.3)"
              : "rgba(255, 255, 255, 0.10)",
          boxShadow: focused
            ? "0 0 0 3px rgba(255,255,255,0.04), 0 8px 30px rgba(0,0,0,0.2)"
            : "0 0 0 0px transparent",
        }}
        transition={{ duration: 0.25 }}
        className={cn(
          "relative flex h-13 w-full items-center overflow-hidden rounded-xl border",
          "bg-white/[0.045] backdrop-blur-xl",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        {/* Glossy top highlight */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        {/* Focus glow */}
        <motion.div
          initial={false}
          animate={{ opacity: focused ? 1 : 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.06] to-transparent"
        />

        <input
          {...props}
          id={inputId}
          ref={ref}
          disabled={disabled}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          aria-invalid={error ? true : undefined}
          className={cn(
            "relative z-10 h-full w-full bg-transparent px-4",
            "text-sm text-white outline-none",
            "placeholder:text-white/30",
            "selection:bg-white/20",
            "disabled:cursor-not-allowed",
            className
          )}
        />
      </motion.div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-400"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
});

AceternityInput.displayName = "AceternityInput";

export { AceternityInput };
