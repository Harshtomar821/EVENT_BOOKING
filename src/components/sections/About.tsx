import { HeartHandshake, ShieldCheck, Sparkles, Users, UserRoundCheck } from "lucide-react";

const BENEFITS = [
  { icon: HeartHandshake, title: "Better Communication Skills" },
  { icon: ShieldCheck, title: "Improved Confidence" },
  { icon: Users, title: "Understanding Human Behaviour" },
  { icon: Sparkles, title: "Better Social Interactions" },
  { icon: UserRoundCheck, title: "Personality Development" },
];

export function About() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-5 py-20">
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-gold">ABOUT THE WORKSHOP</p>
          <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">What are people really telling you?</h2>
          <div className="mt-6 space-y-4 text-muted">
            <p>Ever wondered what someone is really thinking? Why some people instantly attract attention, while others struggle to make an impression?</p>
            <p>Can you tell if someone is confident, uncomfortable, interested or hiding something? Come discover the fascinating world of body language, and learn directly from one of India&apos;s most recognised experts in behavioural analysis.</p>
            <p className="text-sm">Body language offers useful cues, not certainties. This workshop teaches you to observe thoughtfully and in context, not to read minds.</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-gold">WHY ATTEND</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title }) => (
              <li key={title} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 transition-colors hover:border-gold/60">
                <Icon className="shrink-0 text-gold" size={20} />
                <span className="text-sm font-medium">{title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
