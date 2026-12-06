"use client";
import { useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import DartSendButton from "@/components/ui/paper-button";
import { EVENT } from "@/lib/event";
import { downloadInvoice } from "@/lib/invoice";
import type { PaidSummary } from "@/types";

const GREEN = "#1a9d4b";

export function RegistrationSuccess({ data, onClose }: { data: PaidSummary; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const total = `Rs.${(data.amount / 100).toFixed(2)}`;
  const qrs: (string | null)[] = data.qrs?.length ? data.qrs : [null];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-title"
      className="fixed inset-0 z-[60] overflow-y-auto"
      style={{ background: `linear-gradient(180deg, #22b45a 0%, ${GREEN} 55%, #138a3f 100%)` }}
    >
      <style>{`
        @keyframes tick-pop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1);opacity:1}}
        @keyframes tick-draw{to{stroke-dashoffset:0}}
        @keyframes tick-ring{0%{transform:scale(1);opacity:.5}100%{transform:scale(1.9);opacity:0}}
        @keyframes ticket-up{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}
      `}</style>

      <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center px-4 py-10">
        {/* Big animated tick */}
        <div className="relative h-28 w-28">
          <span
            className="absolute inset-0 rounded-full bg-white/40"
            style={{ animation: "tick-ring 1.2s ease-out .3s both" }}
          />
          <div
            className="relative grid h-28 w-28 place-items-center rounded-full bg-white shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)]"
            style={{ animation: "tick-pop .55s cubic-bezier(.2,.9,.3,1.2) both" }}
          >
            <svg width="64" height="64" viewBox="0 0 56 56" fill="none">
              <path
                d="M14 29 L25 40 L43 18"
                stroke={GREEN}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="50"
                strokeDashoffset="50"
                style={{ animation: "tick-draw .5s ease-out .35s forwards" }}
              />
            </svg>
          </div>
        </div>

        <h2 id="success-title" className="mt-6 font-display text-2xl font-bold text-white">
          Payment Successful
        </h2>

        {/* Tickets (one per QR) */}
        <div className="mt-8 w-full space-y-6">
          {qrs.map((qr, i) => (
            <div
              key={i}
              className="relative w-full overflow-hidden rounded-3xl bg-white text-neutral-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]"
              style={{ animation: "ticket-up .55s ease-out .5s both" }}
            >
              {/* Top: poster + event details */}
              <div className="relative flex gap-4 px-5 pb-5 pt-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/poster.jpg"
                  alt=""
                  className="h-[118px] w-[79px] shrink-0 rounded-lg border-2 border-[#bea046] object-cover shadow-md"
                  onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                />
                <div className="min-w-0 flex-1 pr-5">
                  <h3 className="text-lg font-bold leading-tight">{EVENT.title}</h3>
                  {EVENT.subtitle ? <p className="mt-2 text-sm text-neutral-500">{EVENT.subtitle}</p> : null}
                  <p className="mt-2 text-sm text-neutral-500">{EVENT.date} | {EVENT.time}</p>
                  <p className="mt-2 text-sm text-neutral-500">{EVENT.venue}</p>
                </div>
                <span
                  className="absolute right-3 top-5 text-[11px] text-neutral-400"
                  style={{ writingMode: "vertical-rl" }}
                >
                  E-Ticket
                </span>
              </div>

              {/* Tear line with notches */}
              <div className="relative h-0">
                <span className="absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full" style={{ background: GREEN }} />
                <span className="absolute -right-3.5 -top-3.5 h-7 w-7 rounded-full" style={{ background: GREEN }} />
                <div className="mx-7 border-t-2 border-dotted border-neutral-300" />
              </div>

              {/* QR box */}
              <div className="mx-2.5 mt-5 flex items-center gap-3 rounded-2xl bg-neutral-100 p-4">
                <div className="grid h-[130px] w-[130px] shrink-0 place-items-center rounded-xl bg-white p-2">
                  {qr ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qr} alt="Entry QR" className="h-full w-full" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 text-center">
                  <p className="text-sm text-neutral-500">1 Ticket(s)</p>
                  <p className="mt-3 break-words text-xl font-medium uppercase leading-tight">{data.fullName}</p>
                  <p className="mt-4 break-all text-xs font-bold">BOOKING ID: {data.registrationId}</p>
                </div>
              </div>

              {/* Note */}
              <p className="mx-6 mt-5 text-center text-sm leading-relaxed text-neutral-500">
                A confirmation is sent on e-mail within 15 minutes of booking.
              </p>

              {/* Total */}
              <div className="mt-5 flex items-center justify-between border-t border-neutral-200 px-5 py-3.5 text-sm">
                <span>Total Amount</span>
                <span className="flex items-center gap-1">
                  {total}
                  <ChevronDown size={14} />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div className="mt-8 flex w-full flex-col items-center gap-3 pb-4">
          <DartSendButton
            label="Download Ticket"
            ariaLabel="Download registration ticket PDF"
            sentLabel="Downloaded"
            holdMs={1500}
            theme="dark"
            className="w-full"
            onSend={() => downloadInvoice(data)}
          />

          <Button
            variant="outline"
            className="w-full border-white/70 bg-transparent text-white hover:bg-white/15 hover:text-white"
            onClick={onClose}
          >
            Book Another Ticket
          </Button>
        </div>
      </div>
    </div>
  );
}
