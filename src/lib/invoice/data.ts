import { randomBytes } from "crypto";
import type { Invoice, InvoiceItem } from "@prisma/client";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/site";
import { invoiceNumber, invoiceTotals, lineAmount, type InvoiceStatus } from "./calc";
import { getBusinessInfo, type BusinessInfo } from "./business";

export interface InvoiceView {
  id: string;
  token: string;
  number: string;
  customerName: string;
  customerPhone: string | null;
  customerAddress: string | null;
  issueDate: string;
  dueDate: string;
  notes: string | null;
  items: {
    title: string;
    description: string | null;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
  total: number;
  paid: number;
  balance: number;
  status: InvoiceStatus;
  publicUrl: string;
}

export type InvoiceWithItems = Invoice & { items: InvoiceItem[] };

export const itemsInOrder = { items: { orderBy: { sortOrder: "asc" as const } } };

/** 32 URL-safe characters (192 random bits) — the only key to a public invoice. */
export function newShareToken(): string {
  return randomBytes(24).toString("base64url");
}

export function publicInvoiceUrl(token: string): string {
  return `${SITE_URL.replace(/\/$/, "")}/invoice/${token}`;
}

export function invoiceQrDataUrl(url: string, width = 480): Promise<string> {
  return QRCode.toDataURL(url, { width, margin: 1, color: { dark: "#001353", light: "#ffffff" } });
}

export function toInvoiceView(invoice: InvoiceWithItems): InvoiceView {
  const items = invoice.items.map((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    return {
      title: item.title,
      description: item.description,
      quantity,
      unitPrice,
      amount: lineAmount({ quantity, unitPrice }),
    };
  });
  const totals = invoiceTotals(items, Number(invoice.paidAmount));
  return {
    id: invoice.id,
    token: invoice.token,
    number: invoiceNumber(invoice.seq),
    customerName: invoice.customerName,
    customerPhone: invoice.customerPhone,
    customerAddress: invoice.customerAddress,
    issueDate: invoice.issueDate.toISOString().slice(0, 10),
    dueDate: invoice.dueDate.toISOString().slice(0, 10),
    notes: invoice.notes,
    items,
    ...totals,
    publicUrl: publicInvoiceUrl(invoice.token),
  };
}

export interface InvoiceDocumentData {
  invoice: InvoiceView;
  business: BusinessInfo;
  qrDataUrl: string;
}

export async function getInvoiceDocument(
  where: { id: string } | { token: string },
): Promise<InvoiceDocumentData | null> {
  const row = await prisma.invoice.findUnique({ where, include: itemsInOrder });
  if (!row) return null;
  const invoice = toInvoiceView(row);
  const [business, qrDataUrl] = await Promise.all([
    getBusinessInfo(),
    invoiceQrDataUrl(invoice.publicUrl),
  ]);
  return { invoice, business, qrDataUrl };
}
