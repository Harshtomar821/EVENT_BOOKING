import Image from "next/image";
import { Mic } from "lucide-react";
import { EVENT } from "@/lib/event";

export function Speaker() {
  return (
    <section id="speaker" className="mx-auto max-w-6xl px-5 py-20">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-gold/30">
          <Image src="/speaker-placeholder.svg" alt={`${EVENT.speaker}, ${EVENT.speakerTitle}`} width={480} height={600} unoptimized className="h-auto w-full" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-gold">YOUR SPEAKER</p>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl"><span className="gold-text">{EVENT.speaker.toUpperCase()}</span></h2>
          <p className="mt-3 text-lg font-semibold">{EVENT.speakerTitle}</p>
          <p className="mt-5 text-muted">Learn directly from one of India&apos;s most recognised experts in body language and behavioural analysis.</p>
          <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-line bg-card px-5 py-4">
            <Mic className="text-gold" size={20} />
            <div>
              <p className="text-xs text-muted">As featured on</p>
              <p className="text-sm font-semibold">{EVENT.featuredOn}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
