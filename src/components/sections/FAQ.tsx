import { ChevronDown } from "lucide-react";
import { EVENT, DISPLAY_TICKET_PRICE } from "@/lib/event";
import { formatINR } from "@/lib/utils";

const FAQS = [
  { q: "What is the ticket price?", a: `Each ticket costs ${formatINR(DISPLAY_TICKET_PRICE)}.` },
  { q: "Where will the event take place?", a: `The workshop will be held at ${EVENT.venue}.` },
  { q: "What time does the workshop start?", a: `It runs on ${EVENT.date} from ${EVENT.time}. We suggest arriving a little early.` },
  { q: "Is food included?", a: `Your ticket includes ${formatINR(EVENT.fnbCredit)} redeemable towards Food & Beverages at The Molecule. Spending beyond that is at your own cost.` },
  { q: "How can I register?", a: "Fill in the registration form on this page and complete the payment through Razorpay. Your seat is confirmed once the payment is verified." },
  { q: "Will I receive registration confirmation?", a: "Yes. A confirmation screen with your Payment ID appears right after verified payment. Please keep your Payment ID handy. Razorpay may also send a payment receipt to the contact details you provide." },
];

export function FAQ() {
  return (
    <section id="faq" className="border-t border-line bg-card/40">
      <div className="mx-auto max-w-3xl px-5 py-20">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold">FAQ</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Good to know</h2>
        <div className="mt-10 space-y-3">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group rounded-2xl border border-line bg-card px-5 py-4 open:border-gold/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {q}
                <ChevronDown className="shrink-0 text-gold transition-transform group-open:rotate-180" size={18} />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
