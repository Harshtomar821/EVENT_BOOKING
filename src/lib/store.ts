import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Registration } from "@/types";

/**
 * Minimal JSON-file store so the project works out of the box locally.
 * Replace with a real DB (Postgres/Prisma, MongoDB) before deploying to a
 * serverless host: their filesystems are read-only / ephemeral.
 */
const FILE = path.join(process.cwd(), ".data", "registrations.json");

let chain: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Registration[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Registration[];
  } catch {
    return [];
  }
}

async function writeAll(rows: Registration[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(rows, null, 2));
}

export function createRegistration(reg: Registration) {
  return withLock(async () => {
    const rows = await readAll();
    rows.push(reg);
    await writeAll(rows);
  });
}

export function findByOrderId(orderId: string) {
  return withLock(async () => (await readAll()).find((r) => r.orderId === orderId) ?? null);
}

/** Atomically flips CREATED -> PAID after provider payment verification. */
export function markPaid(orderId: string, paymentId: string) {
  return withLock(async () => {
    const rows = await readAll();
    const row = rows.find((registration) => registration.orderId === orderId);
    if (!row) return null;
    if (row.status === "PAID") return { row, changed: false };
    row.status = "PAID";
    row.paymentId = paymentId;
    row.paidAt = new Date().toISOString();
    await writeAll(rows);
    return { row, changed: true };
  });
}

