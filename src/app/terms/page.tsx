import Link from "next/link";

export const metadata = { title: "Terms & Conditions | Body Language Live" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20">
      <h1 className="font-display text-3xl font-bold">Terms & Conditions</h1>
      <p className="mt-6 text-muted">Replace this placeholder with your final terms: ticket policy, refund and cancellation policy, entry rules, and event-change terms.</p>
      <Link href="/" className="mt-8 inline-block text-gold underline">Back to homepage</Link>
    </main>
  );
}
