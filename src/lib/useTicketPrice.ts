"use client";

import { useCallback, useEffect, useState } from "react";
import { DISPLAY_TICKET_PRICE } from "@/lib/event";

export function useTicketPrice() {
  const [price, setPrice] = useState<number>(DISPLAY_TICKET_PRICE);
  const [source, setSource] = useState<"default" | "quno">("default");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/ticket-price", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { price?: number; source?: "default" | "quno" };
      if (typeof json.price === "number" && json.price > 0) {
        setPrice(json.price);
        setSource(json.source ?? "default");
      }
    } catch {
      // default price hi dikhta rahega
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { price, source, refresh };
}