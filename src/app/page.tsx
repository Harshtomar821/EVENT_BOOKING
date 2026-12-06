import Image from "next/image";
import { CalendarDays, Clock, MapPin, ArrowDown } from "lucide-react";
import { RegistrationForm } from "@/components/registration/RegistrationForm";
import { EVENT } from "@/lib/event";

const EVENT_DETAILS = [
  { icon: CalendarDays, label: "Date", text: EVENT.date },
  { icon: Clock, label: "Time", text: EVENT.time },
  { icon: MapPin, label: "Venue", text: `${EVENT.venue}, India` },
];

/* ---------- Logo / Header ---------- */
function Logo() {
  return (
    <header className="mx-auto w-full max-w-7xl">
      <a href="/" className="inline-block font-display text-3xl font-bold tracking-wide sm:text-4xl lg:text-5xl">
        <span className="gold-text">BODY</span> LANGUAGE <span className="text-muted">LIVE</span>
      </a>
    </header>
  );
}

/* ---------- Speaker Card ---------- */
function SpeakerCard() {
  return (
    <aside className="w-full">
      <div className="glass-card overflow-hidden rounded-3xl border-gold/25 shadow-[0_0_90px_-42px_var(--color-gold)] transition duration-500 hover:border-gold/40 lg:relative lg:rounded-[2rem]">
        {/* Image */}
        <Image
          src="/speaker.jpg"
          alt={`${EVENT.speaker}, ${EVENT.speakerTitle}`}
          width={480}
          height={600}
          priority
          unoptimized
          className="h-80 w-full object-cover object-top sm:h-96 lg:h-auto lg:max-h-[54rem]"
        />

        {/* Content: below image on mobile, overlay on desktop */}
        <div className="bg-card p-5 sm:p-7 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-transparent lg:bg-gradient-to-t lg:from-black lg:via-black/80 lg:to-transparent lg:px-8 lg:pb-8 lg:pt-16">
          <p className="text-xs font-semibold tracking-[0.25em] text-gold">YOUR SPEAKER</p>
          <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl lg:text-4xl">{EVENT.speaker}</h2>
          <p className="mt-1 text-sm font-semibold text-gold-soft">{EVENT.speakerTitle}</p>

          <p className="mt-3 max-w-md text-sm leading-6 text-white/75">
            Discover how body language can shape confidence, first impressions, and the way you connect with people.
            Learn live from one of India&apos;s most recognised experts in behavioural analysis.
          </p>

          {/* Event details */}
          <ul className="mt-5 grid gap-3 border-t border-white/15 pt-4 text-sm text-white/80 sm:grid-cols-2">
            {EVENT_DETAILS.map(({ icon: Icon, label, text }) => (
              <li key={label} className="glass-panel flex items-center gap-2 rounded-xl px-3 py-2">
                <Icon size={16} className="shrink-0 text-gold" />
                <span>{text}</span>
              </li>
            ))}
          </ul>

          {/* Mobile-only CTA */}
          <a
            href="#register"
            className="glass-button mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-black lg:hidden"
          >
            Reserve your pass <ArrowDown size={16} />
          </a>
        </div>
      </div>
    </aside>
  );
}

/* ---------- Registration Section ---------- */
function RegistrationSection() {
  return (
    <section id="register" className="w-full scroll-mt-6">
      <p className="text-2xs font-semibold tracking-[0.25em] text-gold">RESERVE YOUR PASS</p>
      {/* <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl lg:text-4xl">t for the workshop</h1> */}
      <p className="mb-6 mt-3 text-sm text-muted">
        Fill in your details below to book your place.
      </p>
      <RegistrationForm />
    </section>
  );
}

/* ---------- Page ---------- */
export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-8 lg:py-14">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-gold/10 blur-[140px]" />

      <div className="relative flex flex-col gap-6 lg:gap-12">
        <Logo />

        <div className="mx-auto grid w-full max-w-7xl items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:items-center lg:gap-16">
          {/* Mobile: card first. Desktop: card on right */}
          <div className="order-1 mx-auto w-full max-w-lg lg:order-2 lg:max-w-none">
            <SpeakerCard />
          </div>

          {/* Mobile: form below. Desktop: form on left */}
          <div className="order-2 w-full lg:order-1">
            <RegistrationSection />
          </div>
        </div>
      </div>
    </main>
  );
}