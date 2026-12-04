import "server-only";

/** Ticket price in INR, read on the server only. */
export function getTicketPriceInr(): number {
  const price = Number(process.env.TICKET_PRICE ?? process.env.NEXT_PUBLIC_TICKET_PRICE ?? 1099);
  if (!Number.isInteger(price) || price <= 0) throw new Error("Invalid ticket price configuration");
  return price;
}
