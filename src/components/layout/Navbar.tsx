"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#about", label: "About Event" },
  { href: "#learn", label: "What You'll Learn" },
  { href: "#speaker", label: "Speaker" },
  { href: "#location", label: "Location" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-background/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5" aria-label="Main">
        <a href="#top" className="font-display text-lg font-bold tracking-wide">
          <span className="gold-text">BODY</span> LANGUAGE <span className="text-muted">LIVE</span>
        </a>
        <ul className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="text-sm text-muted transition-colors hover:text-gold">{l.label}</a>
            </li>
          ))}
          <li>
            <a href="#register" className={buttonClasses({ size: "sm" })}>Register Now</a>
          </li>
        </ul>
        <button
          className="rounded-lg p-2 md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <div className="border-t border-line bg-background md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-muted hover:text-gold">
                  {l.label}
                </a>
              </li>
            ))}
            <li className="pt-2">
              <a href="#register" onClick={() => setOpen(false)} className={cn(buttonClasses(), "w-full")}>Register Now</a>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
