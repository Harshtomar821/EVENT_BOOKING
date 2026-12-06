import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const QUNO_OTP_API = "https://api2.qunoindia.com/api/otp";
const CHALLENGE_TTL_SECONDS = 5 * 60;
const VERIFICATION_TOKEN_TTL_SECONDS = 10 * 60;

type QunoOtpResponse = {
  success?: boolean;
  sessionID?: string;
};

type OtpChallengeClaims = {
  exp: number;
  phone: string;
  purpose: "otp-challenge";
  sessionId: string;
};

type VerificationClaims = {
  exp: number;
  phone: string;
  purpose: "verified-phone";
};

export class OtpConfigurationError extends Error {}

export class OtpProviderError extends Error {
  constructor(readonly status: number) {
    super("Quno OTP request failed");
  }
}

export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  const nationalNumber = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(nationalNumber) ? nationalNumber : null;
}

// Apni khud ki random value yahan daal (neeche command hai)
const OTP_SECRET = "5b8c9a64d9e6163248aff1e2e3eeab5afd19392dec173487b44b34e17c4b9930"; // 32+ random characters

function getOtpSecret(): string {
  if (OTP_SECRET.length < 32 || OTP_SECRET.startsWith("PASTE_")) {
    throw new OtpConfigurationError("OTP secret is not set in lib/otp.ts.");
  }
  return OTP_SECRET;
}
async function requestQunoOtp(
  endpoint: "sendphoneotp" | "verifyphoneotp" | "resendphoneotp",
  body: Record<string, string>,
): Promise<QunoOtpResponse> {
  let response: Response;
  try {
    response = await fetch(`${QUNO_OTP_API}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new OtpProviderError(502);
  }

  if (!response.ok) {
    throw new OtpProviderError(response.status);
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new OtpProviderError(502);
  }
  if (typeof result !== "object" || result === null) {
    throw new OtpProviderError(502);
  }

  return result as QunoOtpResponse;
}

export async function sendOtp(phone: string): Promise<string> {
  const response = await requestQunoOtp("sendphoneotp", { phoneNumber: phone });
  if (!response.success || typeof response.sessionID !== "string" || !response.sessionID) {
    throw new OtpProviderError(502);
  }
  return response.sessionID;
}

export async function resendOtp(phone: string, sessionId: string): Promise<string> {
  const response = await requestQunoOtp("resendphoneotp", { phoneNumber: phone, sessionId });
  if (!response.success || typeof response.sessionID !== "string" || !response.sessionID) {
    throw new OtpProviderError(502);
  }
  return response.sessionID;
}

export async function verifyOtp(sessionId: string, code: string): Promise<boolean> {
  const response = await requestQunoOtp("verifyphoneotp", { otpCode: code, sessionId });
  return response.success === true;
}

function signClaims(claims: OtpChallengeClaims | VerificationClaims): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = createHmac("sha256", getOtpSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function readSignedClaims(token: string): unknown | null {
  if (token.length > 2048) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expected = createHmac("sha256", getOtpSecret()).update(payload).digest();
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as unknown;
  } catch {
    return null;
  }
}

export function issueOtpChallengeToken(phone: string, sessionId: string): string {
  return signClaims({
    phone,
    sessionId,
    purpose: "otp-challenge",
    exp: Math.floor(Date.now() / 1000) + CHALLENGE_TTL_SECONDS,
  });
}

export function readOtpChallengeToken(token: string): OtpChallengeClaims | null {
  const claims = readSignedClaims(token);
  if (typeof claims !== "object" || claims === null) return null;

  const candidate = claims as Partial<OtpChallengeClaims>;
  if (
    candidate.purpose !== "otp-challenge" ||
    typeof candidate.phone !== "string" ||
    typeof candidate.sessionId !== "string" ||
    typeof candidate.exp !== "number" ||
    candidate.exp <= Date.now() / 1000
  ) {
    return null;
  }

  return candidate as OtpChallengeClaims;
}

export function issueVerificationToken(phone: string): string {
  return signClaims({
    phone,
    purpose: "verified-phone",
    exp: Math.floor(Date.now() / 1000) + VERIFICATION_TOKEN_TTL_SECONDS,
  });
}

export function isVerificationTokenValid(token: string, phone: string): boolean {
  const claims = readSignedClaims(token);
  if (typeof claims !== "object" || claims === null) return false;

  const candidate = claims as Partial<VerificationClaims>;
  return candidate.purpose === "verified-phone" &&
    candidate.phone === phone &&
    typeof candidate.exp === "number" &&
    candidate.exp > Date.now() / 1000;
}
