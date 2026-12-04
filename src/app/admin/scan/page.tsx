"use client";

import { useEffect, useRef, useState } from "react";
import type { Html5QrcodeScanner } from "html5-qrcode";

type ScanResult = {
  valid: boolean;
  reason?: string;
  name?: string;
  orderId?: string;
  ticket?: string;
};

function isScanResult(value: unknown): value is ScanResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return typeof result.valid === "boolean";
}

export default function ScanPage() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [guardKey, setGuardKey] = useState("");
  const [scannerError, setScannerError] = useState("");
  const keyRef = useRef("");
  const seen = useRef<Set<string>>(new Set());

  keyRef.current = guardKey;

  useEffect(() => {
    let disposed = false;
    let scanner: Html5QrcodeScanner | undefined;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    let busy = false;

    const handleScan = async (text: string) => {
      if (busy || disposed) return;
      busy = true;
      scanner?.pause(true);

      let nextResult: ScanResult;
      if (seen.current.has(text)) {
        nextResult = { valid: false, reason: "ALREADY SCANNED ON THIS DEVICE" };
      } else {
        try {
          const response = await fetch("/api/tickets/scan", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-guard-key": keyRef.current,
            },
            body: JSON.stringify({ code: text }),
          });
          const body: unknown = await response.json();
          if (!isScanResult(body)) throw new Error("The scan service returned an invalid response.");
          nextResult = body;
          if (body.valid) seen.current.add(text);
        } catch (error) {
          console.error("[ticket-scan] Could not validate ticket", error);
          nextResult = { valid: false, reason: "NETWORK OR SERVER ERROR" };
        }
      }

      if (disposed) return;
      setResult(nextResult);
      resetTimer = setTimeout(() => {
        if (disposed) return;
        setResult(null);
        busy = false;
        scanner?.resume();
      }, 2500);
    };

    const startScanner = async () => {
      const { Html5QrcodeScanner: Scanner } = await import("html5-qrcode");
      if (disposed) return;
      scanner = new Scanner("ticket-qr-reader", { fps: 10, qrbox: 250 }, false);
      scanner.render((text) => void handleScan(text), () => {});
    };

    void startScanner().catch((error: unknown) => {
      console.error("[ticket-scan] Could not start camera scanner", error);
      if (!disposed) setScannerError("Could not start the camera. Allow camera access and reload this page.");
    });

    return () => {
      disposed = true;
      if (resetTimer) clearTimeout(resetTimer);
      if (scanner) {
        void scanner.clear().catch((error: unknown) => {
          console.error("[ticket-scan] Could not stop camera scanner", error);
        });
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-white p-4 text-black sm:p-8">
      <section className="mx-auto max-w-xl">
        <h1 className="mb-4 text-2xl font-bold">Ticket Scanner</h1>
        <label htmlFor="guard-key" className="mb-2 block text-sm font-medium">
          Guard key
        </label>
        <input
          id="guard-key"
          type="password"
          autoComplete="current-password"
          value={guardKey}
          onChange={(event) => setGuardKey(event.target.value)}
          className="mb-4 w-full rounded border border-gray-400 p-3"
        />
        <div id="ticket-qr-reader" />
        {scannerError && <p role="alert" className="mt-4 text-red-700">{scannerError}</p>}
        {result && (
          <div
            role="status"
            className={`mt-4 rounded p-4 text-white ${result.valid ? "bg-green-700" : "bg-red-700"}`}
          >
            {result.valid ? (
              <>
                <h2 className="text-2xl font-bold">VALID</h2>
                <p>Name: <strong>{result.name}</strong></p>
                <p>Order ID: <strong>{result.orderId}</strong></p>
                <p>Ticket: <strong>{result.ticket}</strong></p>
              </>
            ) : (
              <h2 className="text-2xl font-bold">{result.reason}</h2>
            )}
          </div>
        )}
        <p className="mt-4 text-sm text-gray-700">
          Duplicate scans are remembered only on this device until the page is reloaded.
        </p>
      </section>
    </main>
  );
}
