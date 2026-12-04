export type RegistrationStatus = "CREATED" | "PAID";

export interface Registration {
  id: string;
  orderId: string;
  status: RegistrationStatus;
  fullName: string;
  mobile: string;
  tickets: number;
  /** Amount in paise, computed on the server */
  amount: number;
  paymentId?: string;
  createdAt: string;
  paidAt?: string;
}

export interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  registrationId: string;
  paymentId: string;
  intentUrl: string;
}

export interface PaidSummary {
  registrationId: string;
  orderId: string;
  fullName: string;
  mobile: string;
  tickets: number;
  amount: number; // paise
  paymentId: string;
  paidAt: string;
  qrs?: string[]; // One data URL per ticket
}