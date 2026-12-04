# Integration

1. Copy `src/` and `public/speaker-placeholder.svg` into your Next.js project (merge; replace `app/layout.tsx`, `app/page.tsx`, `app/globals.css` only if you have no custom content in them).
2. Install:  npm i react-hot-toast react-hook-form zod @hookform/resolvers lucide-react clsx tailwind-merge class-variance-authority server-only qrcode.react
3. Requires Tailwind CSS v4 (`@import "tailwindcss"`), `@/*` -> `src/*` path alias, Node 18+.
4. Copy `.env.example` to `.env.local` and set `OTP_SECRET` to a long random value; never expose it with a `NEXT_PUBLIC_` prefix.
5. Add `.data/` to `.gitignore`. Registrations are stored in `.data/registrations.json` (local only). Swap `src/lib/store.ts` for a real DB before deploying to Vercel.
6. Replace `public/speaker-placeholder.svg` usage with the real photo, and the footer contact placeholders, /terms and /privacy text.

Phone verification uses Quno's send, verify, and resend OTP APIs. Quno OTP challenge tokens are signed server-side; verified-phone tokens expire after 10 minutes.

The server creates the order and UPI intent through Quno APIs. The payment screen supports opening a UPI app or scanning a locally generated QR code. After Quno confirms the payment status, the browser downloads a PDF receipt; a download button is also available on the confirmation screen.

