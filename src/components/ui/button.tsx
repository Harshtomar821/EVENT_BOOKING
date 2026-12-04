import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
  {
    variants: {
      variant: {
      gold: "glass-button text-black",
      outline: "border border-white/15 bg-white/[0.035] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl hover:border-gold/50 hover:bg-white/[0.07] hover:text-gold",
      ghost: "text-foreground hover:bg-white/[0.05] hover:text-gold",
      },
      size: { sm: "h-10 px-5 text-sm", md: "h-12 px-7 text-sm", lg: "h-14 px-9 text-base" },
    },
    defaultVariants: { variant: "gold", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function buttonClasses(opts?: VariantProps<typeof buttonVariants>) {
  return buttonVariants(opts);
}
