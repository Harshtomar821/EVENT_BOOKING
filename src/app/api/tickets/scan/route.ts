import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isTicketTokenConfigured, readTicketToken } from "@/lib/ticketToken";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const expectedKey = process.env.GUARD_KEY;
  const suppliedKey = req.headers.get("x-guard-key") ?? "";
  if (!expectedKey || Buffer.byteLength(expectedKey, "utf8") < 32) {
    return NextResponse.json(
      { valid: false, reason: "SCANNER NOT CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const expected = Buffer.from(expectedKey);
  const supplied = Buffer.from(suppliedKey);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json(
      { valid: false, reason: "UNAUTHORIZED" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isTicketTokenConfigured()) {
    return NextResponse.json(
      { valid: false, reason: "SCANNER NOT CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { valid: false, reason: "INVALID REQUEST" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { valid: false, reason: "INVALID REQUEST" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const code = (body as Record<string, unknown>).code;
  const ticket = readTicketToken(code);
  if (!ticket) {
    return NextResponse.json(
      { valid: false, reason: "INVALID QR" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      valid: true,
      name: ticket.n,
      orderId: ticket.o,
      ticket: `${ticket.i} of ${ticket.t}`,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
