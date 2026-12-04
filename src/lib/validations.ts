import { z } from "zod";

export const MAX_TICKETS = 10;

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long"),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  tickets: z
    .number({ message: "Enter number of tickets" })
    .int("Tickets must be a whole number")
    .min(1, "Minimum 1 ticket")
    .max(MAX_TICKETS, `Maximum ${MAX_TICKETS} tickets per booking`),
});

export const verifySchema = z.object({
  registrationId: z.string().min(1),
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
});

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationOutput = z.output<typeof registrationSchema>;
export type VerifyInput = z.infer<typeof verifySchema>;