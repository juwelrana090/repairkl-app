import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, formatDate, formatMoney, invoiceNumber, invoiceTotals, lineAmount, todayInMalaysia, whatsappDigits } from "../src/lib/invoice/calc";
import { invoiceSchema } from "../src/lib/invoice/schema";

const valid = {
  customerName: "Test Customer",
  issueDate: "2026-12-29",
  dueDate: "2027-01-05",
  paidAmount: 0,
  items: [{ title: "Fridge Repair", quantity: 1, unitPrice: 299 }],
};
const firstError = (input: unknown) => invoiceSchema.safeParse(input).error?.issues[0]?.message;

test("money is summed without float drift", () => {
  assert.equal(lineAmount({ quantity: 3, unitPrice: 0.1 }), 0.3);
  assert.deepEqual(invoiceTotals([{ quantity: 1, unitPrice: 0.1 }, { quantity: 1, unitPrice: 0.2 }], 0.3), {
    total: 0.3, paid: 0.3, balance: 0, status: "PAID",
  });
});

test("status follows the paid amount", () => {
  const items = [{ quantity: 1, unitPrice: 100 }];
  assert.equal(invoiceTotals(items, 0).status, "UNPAID");
  assert.equal(invoiceTotals(items, 40).status, "PARTIAL");
  assert.equal(invoiceTotals(items, 100).status, "PAID");
});

test("formatting", () => {
  assert.equal(invoiceNumber(1), "INV00001");
  assert.equal(formatMoney(1299), "RM1,299.00");
  assert.equal(formatDate("2026-12-29"), "29/12/2026");
  assert.equal(addDays("2026-12-29", 7), "2027-01-05");
  assert.equal(todayInMalaysia(new Date("2026-12-28T17:00:00Z")), "2026-12-29");
  assert.equal(whatsappDigits("011-5580 4809"), "601155804809");
  assert.equal(whatsappDigits("+60 11-5580 4809"), "601155804809");
  assert.equal(whatsappDigits(null), "");
});

test("schema accepts a normal invoice and blanks empty optional fields", () => {
  const parsed = invoiceSchema.parse({ ...valid, customerPhone: "  " });
  assert.equal(parsed.customerPhone, null);
  assert.equal(parsed.notes, null);
});

test("schema rejects bad input", () => {
  assert.equal(firstError({ ...valid, customerName: " " }), "Customer name is required");
  assert.equal(firstError({ ...valid, items: [] }), "Add at least one item");
  assert.equal(firstError({ ...valid, dueDate: "2026-12-01" }), "Due date cannot be before the invoice date");
  assert.equal(firstError({ ...valid, issueDate: "2026-02-31" }), "Enter a valid date");
  assert.equal(firstError({ ...valid, paidAmount: 300 }), "Paid amount is more than the total");
});
