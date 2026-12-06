
"use client";

import { useContext, useEffect, useRef, useState } from "react";
import ParticleSphereAnimation from "@/components/ui/input-otp-10-utils/particalsphear";
import {
  OTPInput,
  OTPInputContext,
  REGEXP_ONLY_DIGITS,
} from "input-otp";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { ShieldCheck } from "lucide-react";
import type { KeyboardEventHandler } from "react";

interface InputOtp10Props {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  isSuccess?: boolean;
  isError?: boolean;
  autoFocus?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
}

const OTP_LENGTH = 4;

const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 450,
  damping: 28,
} as const;

function CustomOTPSlot({
  index,
  isSuccess,
  isError,
}: {
  index: number;
  isSuccess: boolean;
  isError: boolean;
}) {
  const context = useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } =
    context?.slots[index] ?? {};

  const [pulseKey, setPulseKey] = useState(0);
  const prevCharRef = useRef(char);

  useEffect(() => {
    if (char && char !== prevCharRef.current) {
      setPulseKey((prev) => prev + 1);
    }

    prevCharRef.current = char;
  }, [char]);

  return (
    <motion.div
      animate={
        isError
          ? { x: [0, -5, 5, -5, 5, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.35 }}
      className={cn(
  "relative flex h-12 w-11 sm:w-12 items-center justify-center",
  "rounded-xl border font-mono text-xl font-bold",
  "transition-all duration-300 select-none",

  isSuccess
    ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
    : isError
      ? "border-red-400/50 bg-red-400/10 text-red-400"
      : isActive
        ? "border-white/20 bg-black/[0.12] text-foreground"
        : "border-white/[0.10] bg-white/[0.07] text-muted-foreground hover:bg-white/[0.10]",
)}
    >
      <AnimatePresence mode="popLayout">
        {char && (
          <motion.span
            key={`char-${char}`}
            initial={{ opacity: 0, scale: 0.5, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: -6 }}
            transition={SPRING_TRANSITION}
            className="absolute"
          >
            {char}
          </motion.span>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pulseKey > 0 && (
          <motion.div
            key={pulseKey}
            className="pointer-events-none absolute inset-0 rounded-xl border border-primary"
            initial={{ opacity: 0.8, scale: 0.9 }}
            animate={{ opacity: 0, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      {hasFakeCaret && !isSuccess && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <motion.div
            className="h-6 w-0.5 bg-primary"
            animate={{ opacity: [1, 0, 1] }}
            transition={{
              repeat: Infinity,
              duration: 1,
              ease: "easeInOut",
            }}
          />
        </div>
      )}
    </motion.div>
  );
}

export default function InputOtp10({
  value,
  onChange,
  disabled = false,
  isSuccess = false,
  isError = false,
  autoFocus = false,
  onKeyDown,
}: InputOtp10Props) {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-card to-card/60 p-4 backdrop-blur-xl sm:p-5">

      <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />

      <div className="pointer-events-none absolute -bottom-12 -left-12 h-32 w-32 rounded-full bg-primary/5 blur-2xl" />

      <div className="relative flex flex-col items-center gap-4">

        {/* Animated Particle Sphere */}

        <div className="relative flex h-32 w-32 items-center justify-center">

          <div
            className="pointer-events-none absolute inset-0 animate-spin rounded-full border border-dashed border-primary/30"
            style={{ animationDuration: "60s" }}
          />

          <div
            className="pointer-events-none absolute inset-2 animate-spin rounded-full border border-primary/15"
            style={{
              animationDuration: "30s",
              animationDirection: "reverse",
            }}
          />

          <div className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-primary/10" />

          <div
            className={cn(
              "absolute -inset-1 rounded-full animate-pulse transition-all duration-500",
              isSuccess
                ? "bg-gradient-to-t from-emerald-500/0 via-emerald-500/10 to-emerald-500/0"
                : "bg-gradient-to-t from-primary/0 via-primary/5 to-primary/0",
            )}
          />

          <div className="h-24 w-24 overflow-hidden rounded-full">
            <ParticleSphereAnimation className="h-full w-full opacity-90" />
          </div>

          <AnimatePresence>
            {isSuccess && (
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-background/40 backdrop-blur-sm"
              >
                <div className="rounded-full border border-emerald-500/40 bg-emerald-500/20 p-3 text-emerald-400">
                  <ShieldCheck className="h-8 w-8" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Heading */}

        <div className="text-center">
          <h3 className="text-sm font-bold uppercase tracking-tight text-foreground">
            {isSuccess
              ? "Verification Successful"
              : isError
                ? "Invalid Verification Code"
                : "Enter Verification Code"}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {isSuccess
              ? "Your mobile number has been verified successfully."
              : isError
                ? "Please check your OTP and try again."
                : "Enter the 4-digit verification code sent to your mobile number."}
          </p>
        </div>

        {/* Exactly 4 Digit OTP Input */}

        <OTPInput
          maxLength={OTP_LENGTH}
          value={value.slice(0, OTP_LENGTH)}
          onChange={(nextValue) =>
            onChange(nextValue.slice(0, OTP_LENGTH))
          }
          onKeyDown={onKeyDown}
          disabled={disabled}
          autoFocus={autoFocus}
          pattern={REGEXP_ONLY_DIGITS}
          containerClassName="flex items-center justify-center gap-2 sm:gap-2.5"
        >
          {Array.from({ length: OTP_LENGTH }).map((_, index) => (
            <CustomOTPSlot
              key={index}
              index={index}
              isSuccess={isSuccess}
              isError={isError}
            />
          ))}
        </OTPInput>

        {/* Status */}

        <div className="h-4 text-center">
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground/70">
            {isSuccess
              ? "Identity verified"
              : isError
                ? "Verification failed"
                : value.length === 0
                  ? "Awaiting verification code..."
                  : `Entering code: ${value.length} / 4`}
          </span>
        </div>

      </div>
    </div>
  );
}
