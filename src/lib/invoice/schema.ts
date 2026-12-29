import { z } from "zod";
import { invoiceTotals } from "./calc";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  }, "Enter a valid date");

const money = z.number().min(0, "Amounts cannot be negative").max(9_999_999, "Amount is too large");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const invoiceItemSchema = z.object({
  title: z.string().trim().min(1, "Every item needs a description").max(191),
  description: optionalText(500),
  quantity: z.number().positive("Quantity must be more than 0").max(10_000),
  unitPrice: money,
});

export const invoiceSchema = z
  .object({
    customerName: z.string().trim().min(1, "Customer name is required").max(191),
    customerPhone: optionalText(40),
    customerAddress: optionalText(500),
    issueDate: isoDate,
    dueDate: isoDate,
    paidAmount: money,
    notes: optionalText(2000),
    items: z.array(invoiceItemSchema).min(1, "Add at least one item").max(50),
  })
  .superRefine((data, ctx) => {
    if (data.dueDate < data.issueDate) {
      ctx.addIssue({ code: "custom", path: ["dueDate"], message: "Due date cannot be before the invoice date" });
    }
    const { total, balance } = invoiceTotals(data.items, data.paidAmount);
    if (total > 99_999_999) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "Invoice total is too large" });
    }
    if (balance < 0) {
      ctx.addIssue({ code: "custom", path: ["paidAmount"], message: "Paid amount is more than the total" });
    }
  });

export type InvoiceInput = z.infer<typeof invoiceSchema>;
