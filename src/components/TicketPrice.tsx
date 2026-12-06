"use client";

import { formatINR } from "@/lib/utils";
import { useTicketPrice } from "@/lib/useTicketPrice";

export function TicketPrice() {
  const { price } = useTicketPrice();
  return <>{formatINR(price)}</>;
}