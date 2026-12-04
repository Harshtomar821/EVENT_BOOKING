import { NextResponse } from "next/server";
import {
  issueVerificationToken,
  OtpConfigurationError,
  OtpProviderError,
  readOtpChallengeToken,
  verifyOtp,
} from "@/lib/otp";
import { loginByPhone, QunoApiError } from "@/lib/quno";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authCookie(name: string, value: string) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Path=/api/payment",
    "SameSite=Strict",
    "Max-Age=600",
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const value = typeof body === "object" && body !== null ? body : {};
  const challengeToken = "challengeToken" in value && typeof value.challengeToken === "string"
    ? value.challengeToken
    : "";
  const code = "otp" in value && typeof value.otp === "string" ? value.otp : "";
  if (!challengeToken || !/^\d{4}$/.test(code)) {
    return NextResponse.json({ error: "Enter the 4-digit OTP sent to your mobile." }, { status: 400 });
  }

  try {
    const challenge = readOtpChallengeToken(challengeToken);
    if (!challenge) {
      return NextResponse.json({ error: "OTP session expired. Request a new OTP." }, { status: 400 });
    }
    let otpVerified: boolean;
    try {
      otpVerified = await verifyOtp(challenge.sessionId, code);
    } catch (error) {
      if (error instanceof OtpProviderError) {
        console.error("[otp/verify] OTP provider request failed", { status: error.status });
      }
      throw error;
    }
    if (!otpVerified) {
      return NextResponse.json({ error: "Incorrect or expired OTP." }, { status: 400 });
    }

    const verificationToken = issueVerificationToken(challenge.phone);
    let login: Awaited<ReturnType<typeof loginByPhone>>;
    try {
      login = await loginByPhone(challenge.phone, code);
    } catch (error) {
      if (error instanceof QunoApiError) {
        console.error("[otp/verify] Quno phone login failed", {
          reason: error.reason,
          status: error.status,
          failureCode: error.failureCode,
        });
        return NextResponse.json({
          error: "OTP was verified, but Quno sign-in failed. Request a new OTP and try again.",
        }, { status: 502 });
      }
      throw error;
    }
    const response = NextResponse.json({
      ok: true,
      phone: challenge.phone,
      token: verificationToken,
    });
    response.headers.append("Set-Cookie", authCookie("quno_access_token", login.accessToken));
    response.headers.append("Set-Cookie", authCookie("quno_user_id", login.userId));
    return response;
  } catch (error) {
    if (error instanceof OtpConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof OtpProviderError && error.status === 429) {
      return NextResponse.json({ error: "Too many verification attempts. Request a new OTP later." }, { status: 429 });
    }
    if (error instanceof OtpProviderError && (error.status === 400 || error.status === 404)) {
      return NextResponse.json({ error: "Incorrect or expired OTP." }, { status: 400 });
    }

    console.error("[otp/verify] Could not complete phone verification");
    return NextResponse.json({ error: "Could not verify the OTP. Please try again." }, { status: 502 });
  }
}
