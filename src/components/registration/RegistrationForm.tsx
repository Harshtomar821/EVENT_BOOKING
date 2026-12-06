
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { PhoneVerification } from "./PhoneVerification";
import { AceternityInput } from "@/components/ui/aceternity-input";
import { Label } from "@/components/ui/label";
import { RegistrationSuccess } from "./RegistrationSuccess";
import { Button } from "@/components/ui/button";
import { QRCodeSVG } from "qrcode.react";
import { Check, X, Plus, Minus } from "lucide-react";
import { downloadInvoice } from "@/lib/invoice";
import {
  registrationSchema,
  MAX_TICKETS,
  type RegistrationInput,
  type RegistrationOutput,
} from "@/lib/validations";
import {
  checkPaymentStatus,
  startPayment,
} from "@/lib/payment-client";
import { DISPLAY_TICKET_PRICE, EVENT } from "@/lib/event";
import { formatINR } from "@/lib/utils";
import type { CreateOrderResponse, PaidSummary } from "@/types";
import { ScanDocumentButton } from "@/components/scan-document";

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  return message ? (
    <p
      id={id}
      role="alert"
      className="mt-1.5 text-xs font-medium text-red-300"
    >
      {message}
    </p>
  ) : null;
}

function formatElapsed(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  return `${m}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function StepIcon({
  state,
}: {
  state: "done" | "active" | "todo";
}) {
  if (state === "done") {
    return (
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-500 text-white">
        <Check size={14} strokeWidth={3} />
      </span>
    );
  }

  if (state === "active") {
    return (
      <span className="grid h-6 w-6 shrink-0 place-items-center">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      </span>
    );
  }

  return (
    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-white/50" />
  );
}

// Shown under the QR while polling payment result
function PaymentWaitPanel({
  checking,
  message,
}: {
  checking: boolean;
  message: string;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);

    return () => clearInterval(id);
  }, []);

  const detail = checking
    ? "Checking with your bank…"
    : message;

  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-panel mt-6 rounded-2xl border border-white/40 p-4 text-left text-white"
    >
      <style>
        {`@keyframes wait-slide{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}
      </style>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-white">
          Payment status
        </p>

        <span className="rounded-full border border-white/40 bg-white/15 px-2.5 py-0.5 text-xs tabular-nums text-white">
          {formatElapsed(elapsed)}
        </span>
      </div>

      <ol className="mt-4 space-y-4 text-sm">
        <li className="flex items-center gap-3">
          <StepIcon state="done" />
          <span className="text-white">Order created</span>
        </li>

        <li className="flex items-start gap-3">
          <StepIcon state="active" />

          <div className="min-w-0">
            <p className="font-medium text-white">
              Confirming your payment
            </p>

            <p className="mt-0.5 break-words text-xs text-white/80">
              {detail}
            </p>
          </div>
        </li>

        <li className="flex items-center gap-3 text-white/70">
          <StepIcon state="todo" />
          <span>Generating your ticket</span>
        </li>
      </ol>

      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/20">
        <div
          className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-gold to-transparent"
          style={{
            animation: "wait-slide 1.4s ease-in-out infinite",
          }}
        />
      </div>

      <p className="mt-4 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs leading-relaxed text-white/90">
        After paying, please wait 10–30 seconds. Don&apos;t close,
        refresh or pay again — your ticket will appear automatically.
      </p>
    </div>
  );
}

export function RegistrationForm() {
  const [paid, setPaid] = useState<PaidSummary | null>(null);

  const [pendingPayment, setPendingPayment] =
    useState<CreateOrderResponse | null>(null);

  const [qrOverlayOpen, setQrOverlayOpen] = useState(false);

  const [checkingPayment, setCheckingPayment] = useState(false);

  const [paymentStatusMessage, setPaymentStatusMessage] = useState(
    "Waiting for payment confirmation…"
  );

  const [verified, setVerified] = useState<{
    phone: string;
    token: string;
  } | null>(null);

  const [verificationKey, setVerificationKey] = useState(0);

  // Phone section reference for smooth scrolling
  const phoneSectionRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationInput, unknown, RegistrationOutput>({
    resolver: zodResolver(registrationSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      mobile: "",
      tickets: 1,
    },
  });

  const rawTickets = watch("tickets");

  const tickets = Number.isInteger(rawTickets)
    ? Math.min(Math.max(rawTickets, 1), MAX_TICKETS)
    : 1;

  const total = tickets * DISPLAY_TICKET_PRICE;

  // Mobile-friendly: scroll to the phone section and focus its input.
  const promptPhoneVerification = useCallback(() => {
    const phoneSection = phoneSectionRef.current;

    if (!phoneSection) return;

    phoneSection.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    if (!verified) {
      toast.error("Please enter your mobile number first.", {
        duration: 2500,
      });

      // Wait for the smooth scroll to begin, then focus the phone field.
      window.setTimeout(() => {
        const phoneInput = phoneSection.querySelector<HTMLInputElement>(
          'input[type="tel"], input[inputmode="numeric"], input'
        );

        phoneInput?.focus({ preventScroll: true });
        phoneInput?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 350);
    }
  }, [verified]);

  // Validate phone verification before registration
  const handleRegistration = useCallback(() => {
    if (!verified) {
      promptPhoneVerification();
      return;
    }

    handleSubmit(onSubmit)();
  }, [verified, promptPhoneVerification, handleSubmit]);

  const completeRegistration = useCallback(
    (registration: PaidSummary) => {
      toast.success(
        "Payment verified. Registration confirmed!"
      );

      setPaid(registration);
      setPendingPayment(null);
      setQrOverlayOpen(false);
      setPaymentStatusMessage("");

      try {
        downloadInvoice(registration);
      } catch {
        toast.error(
          "Payment succeeded, but the receipt PDF could not be downloaded. Use the download button."
        );
      }

      reset();
      setVerified(null);
      setVerificationKey((key) => key + 1);
    },
    [reset]
  );

  async function onSubmit(values: RegistrationOutput) {
    if (!verified || values.mobile !== verified.phone) {
      toast.error(
        "Verify your mobile number before continuing."
      );

      promptPhoneVerification();
      return;
    }

    const result = await startPayment(
      values,
      verified.token
    );

    if (result.status === "intent") {
      setPendingPayment(result.payment);
      setQrOverlayOpen(true);

      setPaymentStatusMessage(
        "Waiting for payment confirmation…"
      );

      toast(
        "Order ready. Open your UPI app to pay, then return here to check status.",
        {
          icon: "ℹ️",
        }
      );
    } else {
      toast.error(result.message, {
        duration: 8000,
      });
    }
  }

  // Payment status polling
  useEffect(() => {
    if (!pendingPayment) return;

    let cancelled = false;
    let requestInFlight = false;
    let delay = 2000;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      if (
        cancelled ||
        requestInFlight ||
        document.visibilityState === "hidden"
      ) {
        return;
      }

      requestInFlight = true;
      setCheckingPayment(true);

      try {
        const result = await checkPaymentStatus(
          pendingPayment
        );

        if (cancelled) return;

        if (result.status === "success") {
          completeRegistration(result.registration);
          return;
        }

        setPaymentStatusMessage(result.message);
      } catch (error) {
        if (cancelled) return;

        setPaymentStatusMessage(
          error instanceof Error
            ? `Could not check payment status; retrying. ${error.message}`
            : "Could not check payment status; retrying."
        );
      } finally {
        requestInFlight = false;

        if (!cancelled) {
          setCheckingPayment(false);
        }
      }

      if (!cancelled) {
        timer = setTimeout(() => {
          if (document.visibilityState === "visible") {
            void poll();
          } else {
            scheduleNext();
          }
        }, delay);

        delay = Math.min(
          Math.round(delay * 1.5),
          10000
        );
      }
    };

    const scheduleNext = () => {
      if (!cancelled) {
        timer = setTimeout(() => {
          if (document.visibilityState === "visible") {
            void poll();
          } else {
            scheduleNext();
          }
        }, delay);
      }
    };

    const onVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        !requestInFlight
      ) {
        if (timer) clearTimeout(timer);
        void poll();
      }
    };

    document.addEventListener(
      "visibilitychange",
      onVisibilityChange
    );

    void poll();

    return () => {
      cancelled = true;

      if (timer) clearTimeout(timer);

      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange
      );
    };
  }, [pendingPayment, completeRegistration]);

  const fields = [
    {
      name: "fullName",
      label: "Full Name",
      type: "text",
      autoComplete: "name",
      placeholder: "Your full name",
    },
  ] as const;

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();

          if (!verified) {
            promptPhoneVerification();
            return;
          }

          handleSubmit(onSubmit)(event);
        }}
        noValidate
        className="glass-card relative rounded-3xl border-2 border-[#b99a55] p-5 text-white ring-1 ring-[#d6b66a]/35 shadow-[0_0_0_1px_rgba(214,182,106,0.12),0_18px_55px_rgba(0,0,0,0.35)] sm:p-8"
      >
        {/* PHONE VERIFICATION SECTION */}
        <div
          ref={phoneSectionRef}
          id="phone-verification"
          className="scroll-mt-24"
        >
          <PhoneVerification
            key={verificationKey}
            onVerified={(phone, token) => {
              setVerified({
                phone,
                token,
              });

              setValue("mobile", phone, {
                shouldValidate: true,
              });
            }}
            onReset={() => {
              setVerified(null);

              setValue("mobile", "", {
                shouldValidate: true,
              });
            }}
          />
        </div>

        {/* Verification instruction */}
        {!verified && (
          <p className="mt-4 rounded-xl border border-[#f0c75e] bg-[#9b7627]/30 px-3 py-2.5 text-xs font-medium text-white">
            Verify your mobile number above to unlock the rest
            of the form.
          </p>
        )}

        {/* OTHER FORM FIELDS */}
        <fieldset
          disabled={isSubmitting || !!pendingPayment}
          className="min-w-0 disabled:cursor-not-allowed"
        >
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.name}>
                <Label
                  htmlFor={f.name}
                  className="font-medium text-white"
                >
                  {f.label}{" "}
                  <span className="text-[#f2c75c]">*</span>
                </Label>

                <AceternityInput
                  id={f.name}
                  type={f.type}
                  autoComplete={f.autoComplete}
                  placeholder={f.placeholder}
                  disabled={isSubmitting || !!pendingPayment}
                  onClick={() => {
                    if (f.name === "fullName" && !verified) {
                      promptPhoneVerification();
                    }
                  }}
                  aria-invalid={!!errors[f.name]}
                  aria-describedby={`${f.name}-error`}
                  className="h-12 w-full rounded-xl !border-2 !border-[#c5a45e] !bg-[#292929] px-4 py-3 text-sm text-white placeholder:text-white/60 shadow-[0_0_0_1px_rgba(197,164,94,0.15)] transition-all duration-200 focus:!border-[#f2c75c] focus:!ring-2 focus:!ring-[#f2c75c]/25 focus:!outline-none hover:!border-[#e0bd72] disabled:cursor-not-allowed disabled:opacity-50"
                   {...register(f.name)}
                />

                <FieldError
                  id={`${f.name}-error`}
                  message={errors[f.name]?.message}
                />
              </div>
            ))}

            {/* TICKET COUNTER */}
            <div className="sm:col-span-2">
              <Label
                htmlFor="tickets-count"
                className="font-medium text-white"
              >
                Number of Tickets
              </Label>

              <div className="mt-2 flex h-[60px] items-center justify-between rounded-xl border-2 border-[#a99162] bg-[#292929]/95 p-1.5 backdrop-blur-xl">
                <button
                  type="button"
                  disabled={tickets <= 1 || isSubmitting}
                  onClick={() =>
                    setValue(
                      "tickets",
                      Math.max(1, tickets - 1),
                      {
                        shouldValidate: true,
                        shouldDirty: true,
                      }
                    )
                  }
                  aria-label="Decrease number of tickets"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#f0c75e] bg-gold text-black shadow-[0_2px_10px_rgba(214,182,106,0.25)] transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus size={18} />
                </button>

                <div className="flex min-w-0 flex-1 flex-col items-center justify-center">
                  <span
                    id="tickets-count"
                    className="text-xl font-semibold tabular-nums text-white"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {tickets}
                  </span>

                  <span className="text-[10px] font-semibold tracking-[0.18em] text-white/80">
                    {tickets === 1 ? "TICKET" : "TICKETS"}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={
                    tickets >= MAX_TICKETS ||
                    isSubmitting
                  }
                  onClick={() =>
                    setValue(
                      "tickets",
                      Math.min(MAX_TICKETS, tickets + 1),
                      {
                        shouldValidate: true,
                        shouldDirty: true,
                      }
                    )
                  }
                  aria-label="Increase number of tickets"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gold text-black shadow-[0_2px_12px_rgba(214,182,106,0.35)] transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={18} />
                </button>
              </div>

              <p className="mt-1.5 text-xs text-white/80">
                Select between 1 and {MAX_TICKETS} tickets.
              </p>

              <FieldError
                id="tickets-error"
                message={errors.tickets?.message}
              />

              <input
                type="hidden"
                {...register("tickets", {
                  valueAsNumber: true,
                })}
              />
            </div>
          </div>

          {/* PRICE SUMMARY */}
          <div
            className="glass-panel mt-6 rounded-2xl border border-[#a99162] bg-[#252525]/95 p-5 text-sm text-white"
            aria-live="polite"
          >
            <div className="flex justify-between text-white/90">
              <span>Ticket price</span>
              <span>
                {formatINR(DISPLAY_TICKET_PRICE)}
              </span>
            </div>

            <div className="mt-2 flex justify-between text-white/90">
              <span>Tickets</span>
              <span>× {tickets}</span>
            </div>

            <div className="mt-3 flex justify-between border-t border-white/65 pt-3 text-base font-bold">
              <span>Total Amount</span>
              <span className="gold-text">
                {formatINR(total)}
              </span>
            </div>

            <p className="mt-3 text-xs text-white/80">
              Each ticket includes{" "}
              {formatINR(EVENT.fnbCredit)} redeemable towards
              Food &amp; Beverages.
            </p>
          </div>
        </fieldset>

        {/* REGISTER BUTTON - OUTSIDE DISABLED FIELDSET */}
        <div className="mt-6">
          <ScanDocumentButton
            loading={isSubmitting}
            disabled={!!pendingPayment}
            onClick={handleRegistration}
            className="h-auto"
          />
        </div>
      </form>

      {/* PAYMENT QR OVERLAY */}
      {pendingPayment && !paid && (
        <div
          className={
            qrOverlayOpen
              ? "fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
              : "mt-5"
          }
        >
          <section
            role={qrOverlayOpen ? "dialog" : undefined}
            aria-modal={qrOverlayOpen || undefined}
            aria-labelledby="upi-payment-title"
            className={`glass-card relative w-full rounded-3xl border border-white/50 p-6 text-center text-white sm:p-8 ${
              qrOverlayOpen
                ? "max-h-[92vh] max-w-md overflow-y-auto"
                : ""
            }`}
          >
            {qrOverlayOpen ? (
              <button
                type="button"
                onClick={() => setQrOverlayOpen(false)}
                aria-label="Close QR code overlay"
                className="absolute right-4 top-4 rounded-full border border-white/50 bg-white/15 p-2 text-white transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <X size={20} />
              </button>
            ) : (
              <Button
                variant="outline"
                className="mb-4 border-white/60 text-white hover:bg-white/15"
                onClick={() => setQrOverlayOpen(true)}
              >
                Show QR over form
              </Button>
            )}

            <h2
              id="upi-payment-title"
              className="font-display text-xl font-bold text-white"
            >
              Complete your UPI payment
            </h2>

            <p className="gold-text mt-3 text-3xl font-bold">
              {formatINR(pendingPayment.amount / 100)}
            </p>

            <p className="mt-1 break-all text-xs text-white/80">
              Payment ID: {pendingPayment.paymentId}
            </p>

            <a
              href={pendingPayment.intentUrl}
              className="mt-5 inline-flex h-12 items-center justify-center rounded-xl bg-gold px-6 font-semibold text-black shadow-[0_4px_18px_rgba(214,182,106,0.35)] transition hover:brightness-110"
            >
              Open UPI app
            </a>

            <div className="mx-auto mt-5 w-fit rounded-2xl border border-white/60 bg-white p-3 shadow-[0_18px_50px_-22px_rgba(240,217,138,0.65)]">
              <QRCodeSVG
                value={pendingPayment.intentUrl}
                size={220}
                level="M"
                includeMargin
                title="UPI payment QR code"
              />
            </div>

            <p className="mt-2 text-xs text-white/80">
              On desktop, scan this QR code using a UPI app on
              your phone.
            </p>

            <PaymentWaitPanel
              checking={checkingPayment}
              message={paymentStatusMessage}
            />
          </section>
        </div>
      )}

      {/* REGISTRATION SUCCESS */}
      {paid && (
        <RegistrationSuccess
          data={paid}
          onClose={() => {
            setPaid(null);

            window.scrollTo({
              top: 0,
              behavior: "smooth",
            });
          }}
        />
      )}
    </>
  );
}
