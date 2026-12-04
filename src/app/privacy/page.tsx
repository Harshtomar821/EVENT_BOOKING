import Link from "next/link";

export const metadata = { title: "Privacy Policy | Body Language Live" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20">
      <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-6 text-muted">Replace this placeholder with your final policy describing what registration data (name and mobile number) you collect, why, and how long you keep it. Payments are processed by Razorpay.</p>
      <Link href="/" className="mt-8 inline-block text-gold underline">Back to homepage</Link>
    </main>
  );
}
