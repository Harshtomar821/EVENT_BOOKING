import type { CreateOrderResponse, PaidSummary } from "@/types";
import type { RegistrationInput } from "@/lib/validations";

export type PaymentResult =
  | { status: "intent"; payment: CreateOrderResponse }
  | { status: "error"; message: string };

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Something went wrong");
  return data as T;
}

export async function startPayment(
  values: RegistrationInput,
  verificationToken: string,
): Promise<PaymentResult> {
  try {
    const order = await postJson<CreateOrderResponse>("/api/payment/create-order", {
      ...values,
      verificationToken,
    });
    return { status: "intent", payment: order };
  } catch (err) {
    if (err instanceof TypeError) return { status: "error", message: "Network error. Please check your connection and try again." };
    return { status: "error", message: (err as Error).message };
  }
}

export type PaymentStatusResult =
  | { status: "success"; registration: PaidSummary }
  | { status: "pending"; message: string };

export async function checkPaymentStatus(payment: CreateOrderResponse): Promise<PaymentStatusResult> {
  const result = await postJson<{
    success?: boolean;
    status?: "pending";
    message?: string;
    registration?: PaidSummary;
  }>("/api/payment/verify", {
    registrationId: payment.registrationId,
    orderId: payment.orderId,
    paymentId: payment.paymentId,
  });

  if (result.success && result.registration) {
    return { status: "success", registration: result.registration };
  }
  return { status: "pending", message: result.message ?? "Payment is not captured yet. Please check again shortly." };
}
