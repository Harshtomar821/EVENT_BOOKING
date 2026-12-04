import { NextResponse } from "next/server";
import { issueOtpChallengeToken, normalizePhone, OtpConfigurationError, OtpProviderError, sendOtp } from "@/lib/otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const phone = typeof body === "object" && body !== null && "phone" in body && typeof body.phone === "string"
    ? normalizePhone(body.phone)
    : null;
  if (!phone) {
    return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number." }, { status: 400 });
  }

  try {
    const sessionId = await sendOtp(phone);
    return NextResponse.json({ ok: true, challengeToken: issueOtpChallengeToken(phone, sessionId) });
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

    console.error("[otp/send] Quno OTP request failed");
    return NextResponse.json({ error: "Could not send the OTP. Please try again." }, { status: 502 });
  }
}
