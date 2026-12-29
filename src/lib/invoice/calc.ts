// Pure invoice maths and formatting — safe to import from client components,
// server code and tests. Money is summed in integer sen to avoid float drift.

export const DEFAULT_INVOICE_NOTES =
  "3 month warranty (only on spare parts we replace, not the full fridge or washing machine).";

export const DEFAULT_DUE_DAYS = 7;

export interface InvoiceLineInput {
  quantity: number;
  unitPrice: number;
}

export type InvoiceStatus = "PAID" | "PARTIAL" | "UNPAID";

const toSen = (value: number) => Math.round(value * 100);

export function lineAmount({ quantity, unitPrice }: InvoiceLineInput): number {
  return Math.round((toSen(quantity) * toSen(unitPrice)) / 100) / 100;
}

export function invoiceTotals(items: InvoiceLineInput[], paidAmount: number) {
  const totalSen = items.reduce((sum, item) => sum + toSen(lineAmount(item)), 0);
  const paidSen = toSen(paidAmount);
  const balanceSen = totalSen - paidSen;
  const status: InvoiceStatus =
    totalSen > 0 && balanceSen <= 0 ? "PAID" : paidSen > 0 ? "PARTIAL" : "UNPAID";
  return {
    total: totalSen / 100,
    paid: paidSen / 100,
    balance: balanceSen / 100,
    status,
  };
}

export function invoiceNumber(seq: number): string {
  return `INV${String(seq).padStart(5, "0")}`;
}

export function formatMoney(value: number): string {
  return `RM${value.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "2026-12-29" → "29/12/2026". */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/** Today's calendar date in Malaysia as YYYY-MM-DD. */
export function todayInMalaysia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Digits for wa.me: Malaysian local numbers (011…) get the 60 country code. */
export function whatsappDigits(phone: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.startsWith("0") ? `6${digits}` : digits;
}
