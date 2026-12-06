import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRegistration } from "@/lib/store";
import { isVerificationTokenValid, normalizePhone, OtpConfigurationError } from "@/lib/otp";
import { registrationSchema } from "@/lib/validations";
import {
  createQunoOrder,
  createQunoRazorpayOrder,
  createQunoUpiIntent,
  createQunoUserProfileAddress,
  getQunoBookingProduct,
  getQunoShippingAddresses,
  updateQunoUserProfile,
} from "@/lib/quno";
import type { CreateOrderResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_SHIPPING_ADDRESS = {
  houseNumber: "2",
  apartmentName: "Sagar taal road",
  city: "Gwalior",
  state: "Madhya Pradesh",
  pinCode: 474001,
  addressType: 0,
  isPrimary: false,
};

function isDefaultShippingAddress(address: Awaited<ReturnType<typeof getQunoShippingAddresses>>[number]) {
  const info = address.addressInfo;
  return (
    info.houseNumber.trim() === DEFAULT_SHIPPING_ADDRESS.houseNumber &&
    info.apartmentName.trim().toLowerCase() === DEFAULT_SHIPPING_ADDRESS.apartmentName.toLowerCase() &&
    info.city.trim().toLowerCase() === DEFAULT_SHIPPING_ADDRESS.city.toLowerCase() &&
    info.state.trim().toLowerCase() === DEFAULT_SHIPPING_ADDRESS.state.toLowerCase() &&
    String(info.pinCode) === String(DEFAULT_SHIPPING_ADDRESS.pinCode)
  );
}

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

  let step = "read Quno login";
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("quno_access_token")?.value;
    const userId = cookieStore.get("quno_user_id")?.value;
    if (!accessToken || !userId) {
      return NextResponse.json({ error: "Your Quno login expired. Verify your phone again." }, { status: 401 });
    }

    step = "getbookingproduct";
    const product = await getQunoBookingProduct(accessToken);

    if (data.tickets > product.totalStock) {
      return NextResponse.json({ error: "Not enough tickets available." }, { status: 409 });
    }

    const ticketPrice = product.productPrice;
    const totalInr = ticketPrice * data.tickets;
    const amountPaise = Math.round(totalInr * 100);
    const receipt = `CART_${Date.now()}`;

    step = "UpdateUserProfile";
    await updateQunoUserProfile(accessToken, userId, data.fullName);

    step = "getuseraddresses";
    let shippingAddress = (await getQunoShippingAddresses(accessToken, userId))
      .find(isDefaultShippingAddress);
    if (!shippingAddress) {
      step = "createuserprofileaddresses";
      await createQunoUserProfileAddress(accessToken, userId, DEFAULT_SHIPPING_ADDRESS);
      step = "getuseraddresses after creating address";
      shippingAddress = (await getQunoShippingAddresses(accessToken, userId))
        .find(isDefaultShippingAddress);
    }
    if (!shippingAddress) {
      throw new Error("Quno did not return the configured shipping address.");
    }

    step = "CreateNewOrderV2";
    const qunoOrder = await createQunoOrder(accessToken, {
      userId,
      fullName: data.fullName,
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
      shippingAddressId: shippingAddress.addressId,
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

    step = "createrazorpayorder";
    const razorpayOrder = await createQunoRazorpayOrder(accessToken, qunoOrder.orderId, {
      amount: amountPaise,
      currency: 0,
      receipt,
    });
    if (razorpayOrder.amount !== amountPaise) {
      console.error("[create-order] Quno Razorpay order amount did not match the registration total");
      return NextResponse.json({ error: "The payment provider returned an incorrect amount." }, { status: 502 });
    }

    step = "CreateUpiIntent";
    const upiIntent = await createQunoUpiIntent(accessToken, {
      orderId: razorpayOrder.orderId,
      contact: phone,
      email: "void@razorpay.com",
    }, totalInr);

    const registrationId = qunoOrder.orderId;
    step = "save registration";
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
    console.error("[create-order] Could not create payment order", { step, error: err });
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
}