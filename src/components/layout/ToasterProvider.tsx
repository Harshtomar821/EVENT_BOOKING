"use client";
import { Toaster } from "react-hot-toast";

export function ToasterProvider() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: { background: "#131316", color: "#f5f2ea", border: "1px solid #26262c" },
        success: { iconTheme: { primary: "#d4af37", secondary: "#000" } },
      }}
    />
  );
}
