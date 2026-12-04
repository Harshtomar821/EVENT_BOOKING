import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { ToasterProvider } from "@/components/layout/ToasterProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: "Win Friends & Influence People with Body Language | Gaurav Gill – Gwalior",
  description:
    "A live body language workshop with Gaurav Gill on 13 December 2026, 5–7 PM at The Molecule, Gwalior. Book your seat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="antialiased">
        {children}
        <ToasterProvider />
      </body>
    </html>
  );
}
