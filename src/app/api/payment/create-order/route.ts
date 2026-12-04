import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getTicketPriceInr } from "@/lib/pricing";
import { createRegistration } from "@/lib/store";
import { isVerificationTokenValid, normalizePhone, OtpConfigurationError } from "@/lib/otp";
import { registrationSchema } from "@/lib/validations";
import { createQunoOrder, createQunoRazorpayOrder, createQunoUpiIntent } from "@/lib/quno";
import type { CreateOrderResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const requestBody = typeof body === "object" && body !== null && !Array.isArray(body)
    ? body as Record<string, unknown>
    : {};
  const verificationToken = typeof requestBody.verificationToken === "string"
    ? requestBody.verificationToken
    : "";
  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const phone = normalizePhone(data.mobile);
  if (!phone || !verificationToken) {
    return NextResponse.json({ error: "Verify your mobile number before starting payment." }, { status: 401 });
  }
  try {
    if (!isVerificationTokenValid(verificationToken, phone)) {
      return NextResponse.json({ error: "Your phone verification has expired. Verify your number again." }, { status: 401 });
    }
  } catch (error) {
    if (error instanceof OtpConfigurationError) {
      return NextResponse.json({ error: "Phone verification is not configured." }, { status: 503 });
    }
    throw error;
  }

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("quno_access_token")?.value;
    const userId = cookieStore.get("quno_user_id")?.value;
    if (!accessToken || !userId) {
      return NextResponse.json({ error: "Your Quno login expired. Verify your phone again." }, { status: 401 });
    }

    const ticketPrice = getTicketPriceInr();
    const totalInr = ticketPrice * data.tickets;
    const amountPaise = totalInr * 100;
    const receipt = `CART_${Date.now()}`;
    const qunoOrder = await createQunoOrder(accessToken, {
      userId,
      couponDiscount: 0,
      couponId: null,
      orderSource: 6,
      orderedProducts: [{
        productVariantId: "CARML21S",
        quantity: data.tickets,
        orderPrice: ticketPrice,
        categoryCode: "WINTER",
      }],
      razorpaySignature: null,
      shippingAddressId: "faebd459-2aeb-4eee-a0b8-c07b5ce79d8b",
      shippingChargesId: "a252d07a-b5f3-4d44-9dc8-f26846908463",
      totalOrderAmount: totalInr,
      totalPayment: totalInr,
      totalSellingPrice: totalInr,
      transaction: {
        transactionReferenceId: "",
        transcationType: 2,
        paymentStatus: 2,
        paymentMethod: 0,
        paymentGateway: "Razorpay",
        paymentGatewayOrderId: "",
        transactionFailedReason: "",
      },
      paymentGateway: "Razorpay",
      paymentGatewayOrderId: "",
      paymentMethod: 0,
      paymentStatus: 2,
      transactionFailedReason: "",
      transactionReferenceId: "",
      transcationType: 2,
    });
    const razorpayOrder = await createQunoRazorpayOrder(accessToken, qunoOrder.orderId, {
      amount: amountPaise,
      currency: 0,
      receipt,
    });
    if (razorpayOrder.amount !== amountPaise) {
      console.error("[create-order] Quno Razorpay order amount did not match the registration total");
      return NextResponse.json({ error: "The payment provider returned an incorrect amount." }, { status: 502 });
    }

    const upiIntent = await createQunoUpiIntent(accessToken, {
      orderId: razorpayOrder.orderId,
      contact: phone,
      email: "void@razorpay.com",
    }, totalInr);

    const registrationId = qunoOrder.orderId;
    await createRegistration({
      id: registrationId,
      orderId: razorpayOrder.orderId,
      status: "CREATED",
      paymentId: upiIntent.paymentId,
      fullName: data.fullName,
      mobile: phone,
      tickets: data.tickets,
      amount: amountPaise,
      createdAt: new Date().toISOString(),
    });

    const res: CreateOrderResponse = {
      orderId: razorpayOrder.orderId,
      amount: amountPaise,
      currency: "INR",
      registrationId,
      paymentId: upiIntent.paymentId,
      intentUrl: upiIntent.intentUrl,
    };
    return NextResponse.json(res);
  } catch (err) {
    console.error("[create-order] Could not create payment order", err);
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
}
