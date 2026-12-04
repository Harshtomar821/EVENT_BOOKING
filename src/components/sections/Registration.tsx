import { RegistrationForm } from "@/components/registration/RegistrationForm";

export function Registration() {
  return (
    <section id="register" className="mx-auto max-w-6xl px-5 py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold tracking-[0.25em] text-gold">RESERVE YOUR SEAT</p>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Register for the workshop</h2>
        <p className="mt-3 text-muted">Secure payment via Razorpay. Your registration is confirmed only after payment is verified.</p>
      </div>
      <div className="mx-auto mt-10 max-w-2xl">
        <RegistrationForm />
      </div>
    </section>
  );
}
