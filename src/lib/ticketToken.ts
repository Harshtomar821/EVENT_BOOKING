import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { MAX_TICKETS } from "@/lib/validations";

export type TicketPayload = {
  n: string;
  o: string;
  i: number;
  t: number;
};

const isTicketPayload = (value: unknown): value is TicketPayload => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const payload = value as Record<string, unknown>;
  return (
    typeof payload.n === "string" &&
    payload.n.length > 0 &&
    payload.n.length <= 80 &&
    typeof payload.o === "string" &&
    payload.o.length > 0 &&
    payload.o.length <= 128 &&
    typeof payload.i === "number" &&
    Number.isInteger(payload.i) &&
    typeof payload.t === "number" &&
    Number.isInteger(payload.t) &&
    payload.t >= 1 &&
    payload.t <= MAX_TICKETS &&
    payload.i >= 1 &&
    payload.i <= payload.t
  );
};

// Apni khud ki random value yahan daal (neeche command hai)
const TICKET_SECRET = "IycawwAUb5Gs461kP00oh2iv_Czn0oy6hAa1JQQsDNY"; // 32+ random characters

function getSecret() {
  const secret = TICKET_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("TICKET_SECRET must contain at least 32 characters.");
  }
  return secret;
}

export function isTicketTokenConfigured() {
  const secret = TICKET_SECRET;
  return !!secret && Buffer.byteLength(secret, "utf8") >= 32;
}

function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function makeTicketToken(payload: TicketPayload) {
  if (!isTicketPayload(payload)) throw new Error("Invalid ticket payload.");
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function readTicketToken(token: unknown): TicketPayload | null {
  if (typeof token !== "string" || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || !/^[A-Za-z0-9_-]{43}$/.test(signature)) return null;

  const expected = Buffer.from(sign(encoded));
  const provided = Buffer.from(signature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  try {
    const payload: unknown = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return isTicketPayload(payload) ? payload : null;
  } catch {
    return null;
  }
}
