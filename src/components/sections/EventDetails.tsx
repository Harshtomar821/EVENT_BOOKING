import type { ReactNode } from "react";
import { CalendarDays, Clock, MapPin, Ticket, UtensilsCrossed } from "lucide-react";
import { EVENT } from "@/lib/event";
import { formatINR } from "@/lib/utils";
import { TicketPrice } from "@/components/TicketPrice";

const CARDS: { icon: typeof Ticket; label: string; value: ReactNode }[] = [
  { icon: CalendarDays, label: "Date", value: EVENT.date },
  { icon: Clock, label: "Time", value: EVENT.time },
  { icon: MapPin, label: "Venue", value: EVENT.venue },
  { icon: Ticket, label: "Ticket", value: <TicketPrice /> },
];

export function EventDetails() {
  return (
    <section id="location" className="border-y border-line bg-card/40">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold">EVENT DETAILS</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Save the date</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map(({ icon: Icon, label, value }) => (
            <li key={label} className="rounded-3xl border border-line bg-card p-6 transition-colors hover:border-gold/60">
              <Icon className="text-gold" size={22} />
              <p className="mt-4 text-xs uppercase tracking-widest text-muted">{label}</p>
              <p className="mt-1 text-lg font-semibold">{value}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex items-center gap-4 rounded-3xl border border-gold/40 bg-gradient-to-r from-gold/15 to-transparent p-6">
          <UtensilsCrossed className="shrink-0 text-gold" size={28} />
          <p className="text-lg font-semibold">
            {formatINR(EVENT.fnbCredit)} <span className="font-normal text-muted">redeemable towards Food &amp; Beverages at The Molecule.</span>
          </p>
        </div>
      </div>
    </section>
  );
}