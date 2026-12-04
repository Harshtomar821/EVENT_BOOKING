import Link from "next/link";
import { EVENT } from "@/lib/event";

export function Footer() {
  return (
    <footer className="border-t border-line bg-black/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-lg font-bold"><span className="gold-text">BODY</span> LANGUAGE LIVE</p>
          <p className="mt-2 text-sm text-muted">{EVENT.title} {EVENT.subtitle.toLowerCase()}.</p>
        </div>
        <div className="text-sm text-muted">
          <p className="mb-2 font-semibold text-foreground">Venue</p>
          <p>{EVENT.venue}</p>
          <p>{EVENT.date}, {EVENT.time}</p>
        </div>
        <div className="text-sm text-muted">
          <p className="mb-2 font-semibold text-foreground">Contact</p>
          <p>Email: contact@example.com</p>
          <p>Phone: +91 00000 00000</p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-5 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Body Language Live. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/terms" className="hover:text-gold">Terms &amp; Conditions</Link>
            <Link href="/privacy" className="hover:text-gold">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
