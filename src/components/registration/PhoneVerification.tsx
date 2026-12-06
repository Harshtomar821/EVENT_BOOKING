
"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import InputOtp10 from "@/components/ui/input-otp-10";

const OTP_SECONDS = 180;
const OTP_LENGTH = 4;

type Props = {
  onVerified: (phone: string, token: string) => void;
  onReset?: () => void;
};

type ApiResponse = {
  challengeToken?: string;
  error?: string;
  phone?: string;
  retryAfter?: number;
  token?: string;
};

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const emptyOtp = () => Array(OTP_LENGTH).fill("") as string[];

export function PhoneVerification({ onVerified, onReset }: Props) {
  const [phone, setPhone] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(emptyOtp());
  const [challengeToken, setChallengeToken] = useState("");
  const [step, setStep] = useState<"phone" | "otp" | "verified">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showRefreshPopup, setShowRefreshPopup] = useState(false);
  const [showSuccessCard, setShowSuccessCard] = useState(false);

  const otp = otpDigits.join("");
  const timerExpired = step === "otp" && secondsLeft <= 0;

  // Existing timer functionality
  useEffect(() => {
    if (!expiresAt) return;

    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000),
      );

      setSecondsLeft(left);

      if (left === 0) clearInterval(id);
    };

    const id = setInterval(tick, 1000);
    tick();

    return () => clearInterval(id);
  }, [expiresAt]);

  async function post(
    url: string,
    body: object,
  ): Promise<ApiResponse | null> {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      return data;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Something went wrong",
      );

      return null;
    } finally {
      setLoading(false);
    }
  }

  async function sendOtp() {
    const data = await post("/api/otp/send", { phone });

    if (data?.challengeToken) {
      setChallengeToken(data.challengeToken);
      setStep("otp");
      setOtpDigits(emptyOtp());
      setShowSuccessCard(false);
      setExpiresAt(Date.now() + OTP_SECONDS * 1000);
      setSecondsLeft(OTP_SECONDS);
    } else if (data) {
      setError(
        "The OTP service returned an invalid response. Please try again.",
      );
    }
  }

  // OTP verification with 2-second success animation
  async function verifyOtp() {
    if (
      loading ||
      showSuccessCard ||
      otp.length !== OTP_LENGTH ||
      timerExpired
    ) {
      return;
    }

    const data = await post("/api/otp/verify", {
      challengeToken,
      otp,
    });

    if (data?.phone && data.token) {
      setShowSuccessCard(true);

      // Keep success animation visible for 2 seconds
      setTimeout(() => {
        setStep("verified");
        setShowSuccessCard(false);
        onVerified(data.phone!, data.token!);
      }, 1000);

    } else if (data) {
      setError(
        "The verification service returned an invalid response. Please try again.",
      );
    }
  }

  // OTP input handler
  function handleOtpChange(value: string) {
    setOtpDigits(value.split("").slice(0, OTP_LENGTH));
  }

  // Enter-to-verify functionality
  function handleOtpKeyDown(
    e: React.KeyboardEvent<HTMLDivElement>,
  ) {
    if (
      e.key === "Enter" &&
      otp.length === OTP_LENGTH &&
      !loading &&
      !timerExpired &&
      !showSuccessCard
    ) {
      void verifyOtp();
    }
  }

  const inputCls =
    "glass-input h-12 w-full min-w-0 rounded-xl border px-4 text-base outline-none disabled:cursor-not-allowed disabled:opacity-55";

  const btnCls =
    "glass-button h-12 shrink-0 whitespace-nowrap rounded-xl px-3 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-55 sm:px-5 sm:text-sm";

  return (
    <div className="glass-panel mb-6 space-y-3 rounded-2xl p-4 sm:p-5">

      <label className="block text-sm font-medium tracking-wide text-foreground/90">
        Mobile number
      </label>

      {/* Phone row */}

      <div className="flex items-center gap-2">

        <div className="flex min-w-0 flex-1 items-center gap-2">

          <span className="glass-panel flex h-12 items-center rounded-xl px-3 text-sm text-muted">
            +91
          </span>

          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={phone}
            disabled={step !== "phone"}
            onChange={(e) =>
              setPhone(e.target.value.replace(/\D/g, ""))
            }
            className={inputCls}
          />

        </div>

        {step === "phone" && (
          <button
            type="button"
            onClick={sendOtp}
            disabled={loading || phone.length !== 10}
            className={btnCls}
          >
            {loading ? (
              <Loader2 className="mx-auto animate-spin" size={18} />
            ) : (
              "Get OTP"
            )}
          </button>
        )}

        {step === "otp" && !timerExpired && (
          <button type="button" disabled className={btnCls}>
            Resend in {formatTime(secondsLeft)}
          </button>
        )}

        {step === "otp" && timerExpired && (
          <button
            type="button"
            onClick={() => setShowRefreshPopup(true)}
            className={btnCls}
          >
            Resend OTP
          </button>
        )}

        {step === "verified" && (
          <div className="flex h-12 shrink-0 items-center gap-2 text-sm font-semibold text-green-400">
            <CheckCircle2 size={18} />
            Verified
          </div>
        )}

      </div>

      {/* Animated OTP Component */}

      {(step === "otp" || showSuccessCard) && (
        <div className="space-y-3">

          <InputOtp10
            value={otp}
            onChange={handleOtpChange}
            disabled={timerExpired || showSuccessCard}
            isSuccess={showSuccessCard}
            isError={Boolean(error) && !showSuccessCard}
            autoFocus={step === "otp"}
            onKeyDown={handleOtpKeyDown}
          />

          {/* Verify Button */}

          {!showSuccessCard && (
            <button
              type="button"
              onClick={verifyOtp}
              disabled={
                loading ||
                otp.length !== OTP_LENGTH ||
                timerExpired
              }
              className={`${btnCls} w-full`}
            >
              {loading ? (
                <Loader2 className="mx-auto animate-spin" size={18} />
              ) : (
                "Verify"
              )}
            </button>
          )}

        </div>
      )}

      {/* Existing API error */}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-300"
        >
          {error}
        </p>
      )}

      {/* Existing refresh popup */}

      {showRefreshPopup && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="refresh-title"
            className="glass-card w-full max-w-sm rounded-3xl p-6 text-center"
          >

            <h3
              id="refresh-title"
              className="font-display text-lg font-bold"
            >
              Please refresh the page
            </h3>

            <p className="mt-2 text-sm text-muted">
              Your OTP has expired. Refresh the page to start again.
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="glass-button mt-5 h-12 w-full rounded-xl px-5 text-sm font-semibold text-black"
            >
              Refresh page
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
