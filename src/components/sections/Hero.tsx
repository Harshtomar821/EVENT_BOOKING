import type { ReactNode } from "react";
import Image from "next/image";
import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { EVENT } from "@/lib/event";
import { formatINR } from "@/lib/utils";
import { TicketPrice } from "@/components/TicketPrice";

const FACTS: { key: string; icon: typeof Ticket; label: ReactNode }[] = [
  { key: "date", icon: CalendarDays, label: EVENT.date },
  { key: "time", icon: Clock, label: EVENT.time },
  { key: "venue", icon: MapPin, label: EVENT.venue },
  { key: "ticket", icon: Ticket, label: <><TicketPrice /> per ticket</> },
];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="animate-glow pointer-events-none absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-gold/20 blur-[140px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1.25fr_1fr]">
        <div className="animate-fade-up">
          <p className="mb-5 inline-block rounded-full border border-gold/40 px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-gold">
            LIVE WORKSHOP · GWALIOR
          </p>
          <h1 className="font-display text-5xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">
            <span className="gold-text">WIN FRIENDS</span>
            <br />
            &amp; INFLUENCE PEOPLE
          </h1>
          <p className="mt-4 text-xl font-semibold tracking-[0.25em] text-muted sm:text-2xl">{EVENT.subtitle}</p>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Ever wondered why some people instantly attract attention while others struggle to make an impression?
            Learn the fascinating science of body language, live with <strong className="text-foreground">{EVENT.speaker}</strong>.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {FACTS.map(({ key, icon: Icon, label }) => (
              <li key={key} className="flex items-center gap-3 text-sm">
                <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-gold"><Icon size={16} /></span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a href="#register" className={buttonClasses({ size: "lg" })}>REGISTER NOW</a>
            <span className="text-sm text-muted">Includes {formatINR(EVENT.fnbCredit)} F&amp;B credit</span>
          </div>
        </div>

        <div className="animate-fade-up relative mx-auto w-full max-w-sm [animation-delay:200ms]">
          <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-gold/50 to-transparent blur-xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-gold/30 bg-card">
            <Image src="/speaker-placeholder.svg" alt={`${EVENT.speaker}, speaker`} width={480} height={600} priority unoptimized className="h-auto w-full" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-5 pt-12">
              <p className="font-display text-xl font-bold">{EVENT.speaker}</p>
              <p className="text-xs tracking-wide text-gold">{EVENT.speakerTitle}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}