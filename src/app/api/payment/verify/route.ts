import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { findByOrderId, markPaid } from "@/lib/store";
import { getQunoOrderDetails, updateQunoPaymentStatus } from "@/lib/quno";
import { isTicketTokenConfigured, makeTicketToken } from "@/lib/ticketToken";
import { verifySchema } from "@/lib/validations";
import QRCode from "qrcode";
import type { PaidSummary, Registration } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const summary = (registration: Registration, qrs: string[]): PaidSummary => ({
  registrationId: registration.id,
  orderId: registration.orderId,
  fullName: registration.fullName,
  mobile: registration.mobile,
  tickets: registration.tickets,
  amount: registration.amount,
  paymentId: registration.paymentId!,
  paidAt: registration.paidAt ?? new Date().toISOString(),
  qrs,
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
  }
  const { registrationId, orderId, paymentId } = parsed.data;

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("quno_access_token")?.value;
    if (!accessToken) {
      return NextResponse.json({ error: "Your Quno login expired. Verify your phone again." }, { status: 401 });
    }

    const reg = await findByOrderId(orderId);
    if (!reg || reg.id !== registrationId) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (reg.paymentId !== paymentId) {
      return NextResponse.json({ error: "Payment ID does not match this order." }, { status: 400 });
    }

    const providerOrder = await getQunoOrderDetails(accessToken, reg.id);
    const details = providerOrder.details;
    const totalOrderAmount = details?.orderBillingDetail?.totalOrderAmount;
    const paymentDate = details?.paymentDate;
    const captured =
      providerOrder.success
      && details?.orderId === reg.id
      && details.orderStatuses?.orderStatus === 7
      && typeof details.transactionId === "string"
      && details.transactionId.length > 0
      && typeof paymentDate === "string"
      && Number.isFinite(Date.parse(paymentDate))
      && typeof totalOrderAmount === "number"
      && Math.round(totalOrderAmount * 100) === reg.amount;

    if (!captured) {
      return NextResponse.json({
        status: "pending",
        message: "Quno has not confirmed a matching captured payment yet. Do not pay again; check again shortly.",
      });
    }

    if (!isTicketTokenConfigured()) {
      return NextResponse.json({ error: "Ticket QR generation is not configured." }, { status: 503 });
    }
    const qrs = await Promise.all(
      Array.from({ length: reg.tickets }, (_, index) =>
        QRCode.toDataURL(
          makeTicketToken({
            n: reg.fullName,
            o: reg.id,
            i: index + 1,
            t: reg.tickets,
          }),
          { width: 400, errorCorrectionLevel: "M" },
        ),
      ),
    );

    const updated = await updateQunoPaymentStatus(accessToken, reg.id, orderId, paymentId);
    if (!updated.success || updated.failureCode !== 0) {
      return NextResponse.json({
        status: "pending",
        message: "Payment details were found, but Quno could not update the order status yet. Please check again shortly.",
      });
    }

    const result = await markPaid(orderId, paymentId);
    if (!result) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (!result.changed && result.row.paymentId !== paymentId) {
      return NextResponse.json({ error: "This order is already paid" }, { status: 409 });
    }
    // again, we don't check the amount here because we already verified it with Quno above, and we don't check the paidAt timestamp because we trust Quno to have set it correctly.
    return NextResponse.json({ success: true, registration: summary(result.row, qrs) });
  } catch (err) {
    console.error("[verify] Could not check registration payment state", err);
    return NextResponse.json({ error: "Could not check payment status. Please try again." }, { status: 500 });
  }
}
