"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/ui";
import AppIcon from "@/components/ui/AppIcon";
import AdminButton from "@/components/admin/ui/Button";
import { AdminCard } from "@/components/admin/ui/Card";
import { AdminInput, AdminLabel, AdminSelect, AdminTextarea } from "@/components/admin/ui/Field";
import { formatMoney, invoiceTotals, lineAmount } from "@/lib/invoice/calc";
import type { InvoiceFormOptions } from "@/lib/invoice/formOptions";

export interface InvoiceFormValues {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  issueDate: string;
  dueDate: string;
  paidAmount: string;
  notes: string;
  items: { title: string; description: string; quantity: string; unitPrice: string }[];
}

const EMPTY_ITEM = { title: "", description: "", quantity: "1", unitPrice: "" };

export default function InvoiceForm({
  invoiceId,
  initial,
  options,
}: {
  invoiceId?: string;
  initial: InvoiceFormValues;
  options: InvoiceFormOptions;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const set = (key: Exclude<keyof InvoiceFormValues, "items">, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setItem = (index: number, key: keyof typeof EMPTY_ITEM, value: string) =>
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)) }));

  // Appends a picked service, replacing the single untouched starter row.
  const addItem = (item: typeof EMPTY_ITEM) =>
    setForm((f) => {
      const untouched = f.items.length === 1 && !f.items[0].title && !f.items[0].unitPrice;
      return { ...f, items: untouched ? [item] : [...f.items, item] };
    });

  const fillFromCustomer = (id: string) => {
    const c = options.customers.find((x) => x.id === id);
    if (c) setForm((f) => ({ ...f, customerName: c.name, customerPhone: c.phone, customerAddress: c.address }));
  };

  const fillFromBooking = (id: string) => {
    const b = options.bookings.find((x) => x.id === id);
    if (!b) return;
    setForm((f) => ({
      ...f,
      customerName: b.name,
      customerPhone: b.phone,
      customerAddress: b.address,
      paidAmount: String(b.paid),
      items: [{ title: b.item.title, description: b.item.description, quantity: "1", unitPrice: String(b.item.price) }],
    }));
  };

  const numericItems = form.items.map((i) => ({ quantity: Number(i.quantity) || 0, unitPrice: Number(i.unitPrice) || 0 }));
  const totals = invoiceTotals(numericItems, Number(form.paidAmount) || 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(invoiceId ? `/api/admin/invoices/${invoiceId}` : "/api/admin/invoices", {
        method: invoiceId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          paidAmount: Number(form.paidAmount) || 0,
          items: form.items.map((item, i) => ({ ...item, ...numericItems[i] })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the invoice");
      showToast("Invoice saved", "success");
      router.push(`/admin/invoices/${data.id}`);
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save the invoice", "error");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <AdminCard title="Customer" desc="Pick a booking or a registered customer, or type the details">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AdminLabel htmlFor="inv-booking">Fill from booking</AdminLabel>
            <AdminSelect id="inv-booking" value="" onChange={(e) => fillFromBooking(e.target.value)}>
              <option value="">Select a booking…</option>
              {options.bookings.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel htmlFor="inv-customer">Fill from customer</AdminLabel>
            <AdminSelect id="inv-customer" value="" onChange={(e) => fillFromCustomer(e.target.value)}>
              <option value="">Select a customer…</option>
              {options.customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </AdminSelect>
          </div>
          <div>
            <AdminLabel htmlFor="inv-name">Customer name</AdminLabel>
            <AdminInput id="inv-name" required maxLength={191} value={form.customerName} onChange={(e) => set("customerName", e.target.value)} />
          </div>
          <div>
            <AdminLabel htmlFor="inv-phone">Phone</AdminLabel>
            <AdminInput id="inv-phone" type="tel" maxLength={40} value={form.customerPhone} onChange={(e) => set("customerPhone", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <AdminLabel htmlFor="inv-address">Address</AdminLabel>
            <AdminTextarea id="inv-address" rows={2} maxLength={500} value={form.customerAddress} onChange={(e) => set("customerAddress", e.target.value)} />
          </div>
          <div>
            <AdminLabel htmlFor="inv-date">Invoice date</AdminLabel>
            <AdminInput id="inv-date" type="date" required value={form.issueDate} onChange={(e) => set("issueDate", e.target.value)} />
          </div>
          <div>
            <AdminLabel htmlFor="inv-due">Due date</AdminLabel>
            <AdminInput id="inv-due" type="date" required min={form.issueDate} value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
          </div>
        </div>
      </AdminCard>

      <AdminCard title="Items">
        <div>
          <AdminLabel htmlFor="inv-service">Add from service list</AdminLabel>
          <AdminSelect
            id="inv-service"
            value=""
            onChange={(e) => {
              const s = options.services[Number(e.target.value)];
              if (e.target.value && s) addItem({ title: s.title, description: s.description, quantity: "1", unitPrice: String(s.price) });
            }}
          >
            <option value="">Select a service…</option>
            {options.services.map((s, i) => <option key={s.label} value={i}>{s.label} — {formatMoney(s.price)}</option>)}
          </AdminSelect>
        </div>

        {form.items.map((item, i) => (
          <div key={i} className="grid grid-cols-2 gap-4 rounded-xl border border-[#e4e7f0] p-4 sm:grid-cols-[1fr_110px_150px_120px]">
            <div className="col-span-2 sm:col-span-1">
              <AdminLabel htmlFor={`item-title-${i}`}>Item</AdminLabel>
              <AdminInput id={`item-title-${i}`} required maxLength={191} value={item.title} onChange={(e) => setItem(i, "title", e.target.value)} />
            </div>
            <div>
              <AdminLabel htmlFor={`item-qty-${i}`}>Qty</AdminLabel>
              <AdminInput id={`item-qty-${i}`} type="number" required min="0.01" step="0.01" value={item.quantity} onChange={(e) => setItem(i, "quantity", e.target.value)} />
            </div>
            <div>
              <AdminLabel htmlFor={`item-price-${i}`}>Price (RM)</AdminLabel>
              <AdminInput id={`item-price-${i}`} type="number" required min="0" step="0.01" value={item.unitPrice} onChange={(e) => setItem(i, "unitPrice", e.target.value)} />
            </div>
            <div className="flex flex-col justify-end">
              <p className="h-11 content-center text-right text-sm font-semibold text-[#001353]">{formatMoney(lineAmount(numericItems[i]))}</p>
            </div>
            <div className="col-span-2 flex items-start gap-3 sm:col-span-4">
              <div className="flex-1">
                <AdminInput aria-label="Item details" placeholder="Details (optional)" maxLength={500} value={item.description} onChange={(e) => setItem(i, "description", e.target.value)} />
              </div>
              <AdminButton
                variant="ghost"
                size="sm"
                disabled={form.items.length === 1}
                onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, x) => x !== i) }))}
              >
                Remove
              </AdminButton>
            </div>
          </div>
        ))}
        <div>
          <AdminButton variant="outline" size="sm" startIcon={<AppIcon name="plus" className="h-4 w-4" />} onClick={() => setForm((f) => ({ ...f, items: [...f.items, EMPTY_ITEM] }))}>
            Add blank item
          </AdminButton>
        </div>
      </AdminCard>

      <AdminCard title="Payment & notes">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <AdminLabel htmlFor="inv-paid">Paid amount (RM)</AdminLabel>
            <AdminInput id="inv-paid" type="number" min="0" step="0.01" value={form.paidAmount} onChange={(e) => set("paidAmount", e.target.value)} />
            <AdminButton variant="ghost" size="sm" className="mt-1" onClick={() => set("paidAmount", String(totals.total))}>
              Mark fully paid
            </AdminButton>
          </div>
          <dl className="space-y-2 rounded-xl bg-[#f9fafb] p-4 text-sm">
            <div className="flex justify-between"><dt>Total</dt><dd className="font-semibold">{formatMoney(totals.total)}</dd></div>
            <div className="flex justify-between"><dt>Paid</dt><dd>{formatMoney(totals.paid)}</dd></div>
            <div className="flex justify-between border-t border-[#e4e7f0] pt-2 text-base font-semibold text-[#001353]">
              <dt>Balance due</dt><dd>{formatMoney(totals.balance)}</dd>
            </div>
          </dl>
          <div className="sm:col-span-2">
            <AdminLabel htmlFor="inv-notes">Terms or notes</AdminLabel>
            <AdminTextarea id="inv-notes" rows={3} maxLength={2000} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>
      </AdminCard>

      <div className="flex justify-end gap-3">
        <AdminButton variant="outline" disabled={saving} onClick={() => router.back()}>Cancel</AdminButton>
        <AdminButton type="submit" disabled={saving}>{saving ? "Saving…" : "Save invoice"}</AdminButton>
      </div>
    </form>
  );
}
