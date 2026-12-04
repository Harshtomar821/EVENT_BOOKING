import "server-only";

const QUNO_API = "https://api4.qunoindia.com:3443/api";

type QunoEnvelope = {
  success?: boolean;
  errorInfo?: { message?: string; failureCode?: number };
};

export class QunoApiError extends Error {
  constructor(
    readonly operation: string,
    readonly reason: "network" | "invalid-response" | "http-error" | "missing-fields",
    readonly status?: number,
    readonly failureCode?: number,
  ) {
    super(`Quno ${operation} failed.`);
  }
}

async function postQuno<T extends QunoEnvelope>(
  operation: string,
  url: string,
  body: unknown,
  accessToken?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new QunoApiError(operation, "network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new QunoApiError(operation, "invalid-response", response.status);
  }

  if (typeof result !== "object" || result === null) {
    throw new QunoApiError(operation, "invalid-response", response.status);
  }
  if (!response.ok) {
    const failureCode = "errorInfo" in result
      && typeof result.errorInfo === "object"
      && result.errorInfo !== null
      && "failureCode" in result.errorInfo
      && typeof result.errorInfo.failureCode === "number"
      ? result.errorInfo.failureCode
      : undefined;
    throw new QunoApiError(operation, "http-error", response.status, failureCode);
  }

  return result as T;
}

export async function loginByPhone(phoneNumber: string, otp: string) {
  const result = await postQuno<
    QunoEnvelope & {
      userId?: string;
      azureTokenDetail?: { accessToken?: string };
    }
  >("loginbyphone", `${QUNO_API}/user/loginbyphone`, {
    phoneNumber,
    countryCode: "91",
    source: 0,
    otp,
  });

  const accessToken = result.azureTokenDetail?.accessToken;
  if (!result.success || !result.userId || !accessToken) {
    throw new QunoApiError(
      "loginbyphone",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }

  return { userId: result.userId, accessToken };
}

export async function createQunoOrder(accessToken: string, body: unknown) {
  const result = await postQuno<
    QunoEnvelope & { orderId?: string; orderNumber?: string }
  >("CreateNewOrderV2", `${QUNO_API}/order/CreateNewOrderV2`, body, accessToken);

  if (!result.success || !result.orderId) {
    throw new QunoApiError(
      "CreateNewOrderV2",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }

  return { orderId: result.orderId, orderNumber: result.orderNumber };
}

export async function createQunoRazorpayOrder(
  accessToken: string,
  dbOrderId: string,
  body: { amount: number; currency: number; receipt: string },
) {
  const url = new URL(`${QUNO_API}/order/createrazorpayorder`);
  url.searchParams.set("dbOrderId", dbOrderId);
  const result = await postQuno<
    QunoEnvelope & {
      order?: {
        orderId?: string;
        amount?: number;
        receipt?: string;
      };
    }
  >("createrazorpayorder", url.toString(), body, accessToken);

  if (!result.success || !result.order?.orderId || !Number.isSafeInteger(result.order.amount)) {
    throw new QunoApiError(
      "createrazorpayorder",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }

  return {
    orderId: result.order.orderId,
    amount: result.order.amount as number,
    receipt: result.order.receipt ?? body.receipt,
  };
}

export async function createQunoUpiIntent(
  accessToken: string,
  body: { orderId: string; contact: string; email: string },
  expectedAmountInr: number,
) {
  const result = await postQuno<
    QunoEnvelope & {
      createUpiIntentResponse?: { intentUrl?: string; paymentId?: string };
    }
  >("CreateUpiIntent", `${QUNO_API}/payment/CreateUpiIntent`, body, accessToken);

  const intentUrl = result.createUpiIntentResponse?.intentUrl;
  const paymentId = result.createUpiIntentResponse?.paymentId;
  if (!result.success || !intentUrl || !paymentId) {
    throw new QunoApiError(
      "CreateUpiIntent",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }

  let intent: URL;
  try {
    intent = new URL(intentUrl);
  } catch {
    throw new QunoApiError("CreateUpiIntent", "invalid-response");
  }
  if (intent.protocol !== "upi:" || Number(intent.searchParams.get("am")) !== expectedAmountInr) {
    throw new QunoApiError("CreateUpiIntent", "invalid-response");
  }

  return { intentUrl, paymentId };
}

export async function getQunoOrderDetails(accessToken: string, dbOrderId: string) {
  const url = new URL(`${QUNO_API}/order/getorderdetails`);
  url.searchParams.set("orderId", dbOrderId);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new QunoApiError("getorderdetails", "network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new QunoApiError("getorderdetails", "invalid-response", response.status);
  }
  if (!response.ok || typeof result !== "object" || result === null) {
    throw new QunoApiError("getorderdetails", "http-error", response.status);
  }

  const payload = result as QunoEnvelope & {
    orderDetails?: {
      orderId?: string;
      transactionId?: string | null;
      paymentDate?: string | null;
      orderStatuses?: { orderStatus?: number };
      orderBillingDetail?: { totalOrderAmount?: number };
    };
  };
  return {
    success: payload.success === true,
    details: payload.orderDetails,
  };
}

export async function updateQunoPaymentStatus(
  accessToken: string,
  dbOrderId: string,
  razorpayOrderId: string,
  paymentId: string,
) {
  
  const url = new URL(`${QUNO_API}/order/UpdatePaymentOrOrderStatusByOrderId`);
  url.searchParams.set("orderId", dbOrderId);
  const result = await postQuno<
    QunoEnvelope & { errorInfo?: { message?: string; failureCode?: number } }
  >("UpdatePaymentOrOrderStatusByOrderId", url.toString(), {
    transactionReferenceId: paymentId,
    transcationType: 0,
    paymentStatus: 0,
    paymentMethod: 0,
    paymentGateway: "Razorpay",
    paymentGatewayOrderId: razorpayOrderId,
    razorpaySignature: null,
    transactionFailedReason: "",
  }, accessToken);

  return {
    success: result.success === true,
    failureCode: result.errorInfo?.failureCode,
  };
}

