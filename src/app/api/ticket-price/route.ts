import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getQunoBookingProduct } from "@/lib/quno";
import { DISPLAY_TICKET_PRICE } from "@/lib/event";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const accessToken = (await cookies()).get("quno_access_token")?.value;

  if (!accessToken) {
    return NextResponse.json(
      { price: DISPLAY_TICKET_PRICE, source: "default" },
      { headers: NO_STORE },
    );
  }

  try {
    const product = await getQunoBookingProduct(accessToken);
    return NextResponse.json(
      {
        price: product.productPrice,
        mrp: product.mrp,
        totalStock: product.totalStock,
        source: "quno",
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error("[ticket-price] Could not fetch booking product", err);
    return NextResponse.json(
      { price: DISPLAY_TICKET_PRICE, source: "default" },
      { headers: NO_STORE },
    );
  }
}