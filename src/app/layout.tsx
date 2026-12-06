import type { Metadata } from "next";
import { Inter, Playfair_Display, Geist } from "next/font/google";
import { ToasterProvider } from "@/components/layout/ToasterProvider";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: "Win Friends & Influence People with Body Language | Gaurav Gill – Gwalior",
  description:
    "A live body language workshop with Gaurav Gill on 13 December 2026, 5–7 PM at The Molecule, Gwalior. Book your seat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(inter.variable, playfair.variable, "font-sans", geist.variable)}>
      <body className="antialiased">
        {children}
        <ToasterProvider />
      </body>
    </html>
  );
}
