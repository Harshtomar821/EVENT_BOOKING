import { Brain, Eye, Hand, MessageCircle, ShieldCheck, Smile } from "lucide-react";

const ITEMS = [
  { icon: Brain, title: "Understanding Body Language", text: "The fundamentals: how posture, movement and presence shape the way others perceive you." },
  { icon: Smile, title: "Reading Facial Expressions", text: "Learn to notice common expressions and what they may signal in different situations." },
  { icon: Eye, title: "Understanding Eye Contact", text: "How gaze builds trust and rapport, and how to use it naturally in conversation." },
  { icon: ShieldCheck, title: "Identifying Confidence", text: "Spot the signals that tend to accompany confidence, and build them in yourself." },
  { icon: Hand, title: "Understanding Gestures", text: "Hand movements and gestures that reinforce your message and those that undermine it." },
  { icon: MessageCircle, title: "Improving Communication Skills", text: "Bring it together to listen better, speak with impact and connect with people." },
];

export function Learning() {
  return (
    <section id="learn" className="border-y border-line bg-card/40">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold">WHAT YOU&apos;LL LEARN</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Six skills. One powerful session.</h2>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="group relative rounded-3xl border border-line bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/60">
              <span className="absolute right-5 top-4 font-display text-4xl font-bold text-white/5">0{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/10 text-gold transition-colors group-hover:bg-gold group-hover:text-black"><Icon size={22} /></span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
