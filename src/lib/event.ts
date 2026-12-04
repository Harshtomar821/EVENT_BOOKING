export const EVENT = {
  title: "WIN FRIENDS & INFLUENCE PEOPLE",
  subtitle: "WITH BODY LANGUAGE",
  speaker: "Gaurav Gill",
  speakerTitle: "India's #1 Body Language Expert",
  featuredOn: "Raj Shamani's Figuring Out Podcast",
  date: "13 December 2026",
  time: "5 PM – 7 PM",
  venue: "The Molecule, Gwalior",
  fnbCredit: 400,
} as const;

/** Display price only. The server NEVER trusts this value. */
export const DISPLAY_TICKET_PRICE = Number(process.env.NEXT_PUBLIC_TICKET_PRICE ?? 1099);
