import "server-only";

const QUNO_API = "https://api4.qunoindia.com:3443/api";
const QUNO_PROFILE_API = QUNO_API;
const QUNO_USER_PROFILE_API = "https://api4.qunoindia.com:3443/api";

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

function collectRedactions(value: unknown, redactions: Set<string>) {
  if (typeof value === "string" && value.length >= 3) {
    redactions.add(value);
  } else if (typeof value === "number" && String(value).length >= 4) {
    redactions.add(String(value));
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectRedactions(item, redactions));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectRedactions(item, redactions));
  }
}

function sanitizeResponsePreview(value: string, url: string, body: unknown, accessToken?: string) {
  const redactions = new Set<string>();
  collectRedactions(body, redactions);
  if (accessToken) redactions.add(accessToken);
  new URL(url).searchParams.forEach((parameter) => {
    if (parameter.length >= 3) redactions.add(parameter);
  });

  let preview = value;
  for (const secret of redactions) {
    preview = preview.split(secret).join("[redacted]");
  }

  return preview
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-token]")
    .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, "[redacted-id]")
    .replace(/\b\d{10,}\b/g, "[redacted-number]")
    .replace(/"(accessToken|token|authorization)"\s*:\s*"[^"]*"/gi, '"$1":"[redacted]"')
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 400);
}

async function postQuno<T extends QunoEnvelope>(
  operation: string,
  url: string,
  body: unknown,
  accessToken?: string,
  method: "POST" | "PUT" = "POST",
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    console.error("[Quno] Request failed before receiving a response", { operation });
    throw new QunoApiError(operation, "network");
  }

  let responseText: string;
  try {
    responseText = await response.text();
  } catch {
    throw new QunoApiError(operation, "invalid-response", response.status);
  }

  let result: unknown;
  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("[Quno] Received a non-JSON response", {
      operation,
      status: response.status,
      contentType: response.headers.get("content-type"),
      bodyLength: responseText.length,
      ...(process.env.NODE_ENV !== "production"
        ? { bodyPreview: sanitizeResponsePreview(responseText, url, body, accessToken) }
        : {}),
    });
    throw new QunoApiError(
      operation,
      response.ok ? "invalid-response" : "http-error",
      response.status,
    );
  }

  if (typeof result !== "object" || result === null) {
    throw new QunoApiError(
      operation,
      response.ok ? "invalid-response" : "http-error",
      response.status,
    );
  }
  if (!response.ok) {
    const failureCode = "errorInfo" in result
      && typeof result.errorInfo === "object"
      && result.errorInfo !== null
      && "failureCode" in result.errorInfo
      && typeof result.errorInfo.failureCode === "number"
      ? result.errorInfo.failureCode
      : undefined;
    console.error("[Quno] API returned an unsuccessful HTTP status", {
      operation,
      status: response.status,
      contentType: response.headers.get("content-type"),
      failureCode,
      success: "success" in result ? result.success : undefined,
    });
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

export type QunoShippingAddress = {
  addressId: string;
  addressInfo: {
    houseNumber: string;
    apartmentName: string;
    city: string;
    state: string;
    pinCode: number | string;
  };
};

function isQunoShippingAddress(value: unknown): value is QunoShippingAddress {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const address = value as Record<string, unknown>;
  if (typeof address.addressId !== "string" || !address.addressInfo || typeof address.addressInfo !== "object") {
    return false;
  }
  const info = address.addressInfo as Record<string, unknown>;
  return (
    typeof info.houseNumber === "string" &&
    typeof info.apartmentName === "string" &&
    typeof info.city === "string" &&
    typeof info.state === "string" &&
    (typeof info.pinCode === "number" || typeof info.pinCode === "string")
  );
}

export async function getQunoShippingAddresses(accessToken: string, userId: string) {
  const url = new URL(`${QUNO_PROFILE_API}/user/getuseraddresses`);
  url.searchParams.set("userId", userId);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new QunoApiError("GetAllShippingAddresses", "network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new QunoApiError("GetAllShippingAddresses", "invalid-response", response.status);
  }
  if (!response.ok || !result || typeof result !== "object" || Array.isArray(result)) {
    throw new QunoApiError("GetAllShippingAddresses", "http-error", response.status);
  }

  const payload = result as { success?: boolean; addresses?: unknown };
  if (payload.success !== true || !Array.isArray(payload.addresses) || !payload.addresses.every(isQunoShippingAddress)) {
    throw new QunoApiError("GetAllShippingAddresses", "missing-fields", response.status);
  }

  return payload.addresses;
}

export async function updateQunoUserProfile(
  accessToken: string,
  userId: string,
  firstName: string,
) {
  const url = new URL(`${QUNO_USER_PROFILE_API}/user/UpdateUserProfile`);
  url.searchParams.set("userId", userId);
  const result = await postQuno<QunoEnvelope>(
    "UpdateUserProfile",
    url.toString(),
    {
      userId,
      firstName,
      lastName: null,
      phoneNumber: null,
      email: null,
      loginProvider: null,
      aadharNo: null,
      pan: null,
      gender: null,
      profilePhoto: null,
    },
    accessToken,
    "PUT",
  );

  console.info("[Quno] UpdateUserProfile response", {
    profileUpdateAccepted: result.success === true,
    firstNameProvided: Boolean(firstName.trim()),
    failureCode: result.errorInfo?.failureCode,
  });

  if (!result.success) {
    throw new QunoApiError(
      "UpdateUserProfile",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }
  console.info("[Quno] User profile firstName updated successfully");
}

export async function createQunoUserProfileAddress(
  accessToken: string,
  userId: string,
  body: {
    houseNumber: string;
    apartmentName: string;
    city: string;
    state: string;
    pinCode: number;
    addressType: number;
    isPrimary: boolean;
  },
) {
  const url = new URL(`${QUNO_PROFILE_API}/user/createuserprofileaddresses`);
  url.searchParams.set("userId", userId);
  console.log("Creating Quno user profile address", {});
  const result = await postQuno<QunoEnvelope>(
    "createuserprofileaddresses",
    url.toString(),
    body,
    accessToken,
  );

  if (!result.success) {
    throw new QunoApiError(
      "createuserprofileaddresses",
      "missing-fields",
      undefined,
      result.errorInfo?.failureCode,
    );
  }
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

export async function getQunoRazorpayOrderStatusByDbOrderId(
  accessToken: string,
  dbOrderId: string,
) {
  const url = new URL(`${QUNO_API}/order/getrazorpayorderstatusbydborderid`);
  url.searchParams.set("dbOrderId", dbOrderId);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new QunoApiError("getrazorpayorderstatusbydborderid", "network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new QunoApiError(
      "getrazorpayorderstatusbydborderid",
      "invalid-response",
      response.status,
    );
  }
  if (!response.ok || !result || typeof result !== "object" || Array.isArray(result)) {
    throw new QunoApiError(
      "getrazorpayorderstatusbydborderid",
      "http-error",
      response.status,
    );
  }

  const payload = result as QunoEnvelope & { paymentStatus?: unknown };
  return {
    success: payload.success === true,
    paymentStatus: typeof payload.paymentStatus === "string" ? payload.paymentStatus : undefined,
    failureCode: payload.errorInfo?.failureCode,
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

export type QunoBookingProduct = {
  productId: string;
  productVariantId: string;
  productName: string;
  productPrice: number;
  mrp: number;
  totalStock: number;
  categoryId: string;
};

export async function getQunoBookingProduct(accessToken: string): Promise<QunoBookingProduct> {
  const url = `${QUNO_API}/event/getbookingproduct`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new QunoApiError("getbookingproduct", "network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new QunoApiError("getbookingproduct", "invalid-response", response.status);
  }
  if (!response.ok || !result || typeof result !== "object" || Array.isArray(result)) {
    throw new QunoApiError("getbookingproduct", "http-error", response.status);
  }

  const payload = result as QunoEnvelope & { products?: Partial<QunoBookingProduct>[] };
  const product = payload.products?.[0];

  if (
    payload.success !== true ||
    !product ||
    typeof product.productVariantId !== "string" ||
    typeof product.categoryId !== "string" ||
    typeof product.productPrice !== "number" ||
    !Number.isFinite(product.productPrice) ||
    product.productPrice <= 0
  ) {
    throw new QunoApiError(
      "getbookingproduct",
      "missing-fields",
      response.status,
      payload.errorInfo?.failureCode,
    );
  }

  return {
    productId: product.productId ?? "",
    productVariantId: product.productVariantId,
    productName: product.productName ?? "",
    productPrice: product.productPrice,
    mrp: product.mrp ?? product.productPrice,
    totalStock: product.totalStock ?? 0,
    categoryId: product.categoryId,
  };
}