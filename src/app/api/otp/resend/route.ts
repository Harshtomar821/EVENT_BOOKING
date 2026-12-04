import { NextResponse } from "next/server";
import {
  issueOtpChallengeToken,
  OtpConfigurationError,
  OtpProviderError,
  readOtpChallengeToken,
  resendOtp,
} from "@/lib/otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  if (!challengeToken) {
    return NextResponse.json({ error: "OTP session expired. Request a new OTP." }, { status: 400 });
  }

  try {
    const challenge = readOtpChallengeToken(challengeToken);
    if (!challenge) {
      return NextResponse.json({ error: "OTP session expired. Request a new OTP." }, { status: 400 });
    }

    const sessionId = await resendOtp(challenge.phone, challenge.sessionId);
    return NextResponse.json({
      ok: true,
      challengeToken: issueOtpChallengeToken(challenge.phone, sessionId),
    });
  } catch (error) {
    if (error instanceof OtpConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof OtpProviderError && error.status === 429) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait and try again.", retryAfter: 30 },
        { status: 429, headers: { "Retry-After": "30" } },
      );
    }
    if (error instanceof OtpProviderError && (error.status === 400 || error.status === 404)) {
      return NextResponse.json({ error: "OTP session expired. Change the number and request a new OTP." }, { status: 400 });
    }

    console.error("[otp/resend] Quno OTP request failed");
    return NextResponse.json({ error: "Could not resend the OTP. Please try again." }, { status: 502 });
  }
}
