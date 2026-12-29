import { formatDate, formatMoney } from "@/lib/invoice/calc";
import type { InvoiceDocumentData } from "@/lib/invoice/data";

/** On-screen and printed invoice. Keep in step with InvoicePdf.tsx. */
export default function InvoiceDocument({ invoice, business, qrDataUrl }: InvoiceDocumentData) {
  return (
    <article className="mx-auto w-full max-w-[820px] overflow-hidden rounded-2xl border border-[#ddddee] bg-white text-[#001353] [print-color-adjust:exact] print:max-w-none print:rounded-none print:border-0">
      <div className="h-2 bg-[#034795]" />
      <div className="p-5 sm:p-10 print:p-0 print:pt-6">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between print:flex-row print:justify-between">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo/android-chrome-192x192.png" alt={`${business.name} logo`} className="h-16 w-16 rounded-xl" />
            <div className="min-w-0 text-sm text-[#5b6480]">
              <p className="text-xl font-bold text-[#001353]">{business.name}</p>
              {business.tagline && <p>{business.tagline}</p>}
              {business.addressLines.map((line) => <p key={line}>{line}</p>)}
              <p>{business.phone}</p>
              <p className="break-all">{business.email}</p>
              <a href={business.websiteUrl} className="font-medium text-[#034795]">{business.websiteLabel}</a>
            </div>
          </div>
          <p className="text-3xl font-bold tracking-wide text-[#034795] sm:text-4xl">INVOICE</p>
        </header>

        <div className="my-6 h-px bg-[#ddddee]" />

        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between print:flex-row print:justify-between">
          <div className="text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-[#fb6f27]">Bill to</p>
            <p className="mt-1 text-base font-bold">{invoice.customerName}</p>
            {invoice.customerAddress && <p className="max-w-xs whitespace-pre-line text-[#5b6480]">{invoice.customerAddress}</p>}
            {invoice.customerPhone && <p className="text-[#5b6480]">{invoice.customerPhone}</p>}
          </div>
          <dl className="grid grid-cols-[auto_auto] content-start gap-x-6 gap-y-1 text-sm sm:text-right">
            <dt className="font-bold">Invoice #</dt><dd>{invoice.number}</dd>
            <dt className="font-bold">Date</dt><dd>{formatDate(invoice.issueDate)}</dd>
            <dt className="font-bold">Due date</dt><dd>{formatDate(invoice.dueDate)}</dd>
          </dl>
        </div>

        <table className="mt-8 w-full border-collapse text-xs sm:text-sm">
          <thead className="bg-[#001353] text-white">
            <tr>
              <th className="px-2 py-3 sm:px-3 text-left font-bold">Description</th>
              <th className="px-1 py-3 sm:px-2 text-right font-bold">QTY</th>
              <th className="px-1 py-3 sm:px-2 text-right font-bold">Price</th>
              <th className="px-2 py-3 sm:px-3 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, i) => (
              <tr key={i} className="break-inside-avoid border-b border-[#ddddee] align-top">
                <td className="px-2 py-3 sm:px-3">
                  <p className="font-bold">{item.title}</p>
                  {item.description && <p className="text-[#5b6480]">{item.description}</p>}
                </td>
                <td className="px-1 py-3 sm:px-2 text-right">{item.quantity}</td>
                <td className="whitespace-nowrap px-1 py-3 text-right sm:px-2">{formatMoney(item.unitPrice)}</td>
                <td className="whitespace-nowrap px-2 py-3 sm:px-3 text-right">{formatMoney(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex break-inside-avoid items-center justify-between gap-4">
          <div className="min-w-0">
            {invoice.status === "PAID" && (
              <span className="inline-block -rotate-12 rounded-lg border-4 border-[#1a8f5c] px-4 py-1 text-2xl font-bold uppercase tracking-widest text-[#1a8f5c] sm:ml-8 sm:text-3xl">
                Paid
              </span>
            )}
          </div>
          <dl className="w-full max-w-[280px] text-sm">
            <div className="flex justify-between px-3 py-1"><dt>Subtotal</dt><dd>{formatMoney(invoice.total)}</dd></div>
            <div className="flex justify-between px-3 py-1 font-bold"><dt>Total</dt><dd>{formatMoney(invoice.total)}</dd></div>
            <div className="flex justify-between px-3 py-1"><dt>Paid</dt><dd>{formatMoney(invoice.paid)}</dd></div>
            <div className="mt-2 flex justify-between bg-[#001353] px-3 py-3 font-bold text-white">
              <dt>BALANCE DUE</dt><dd>{formatMoney(invoice.balance)}</dd>
            </div>
          </dl>
        </div>

        <footer className="mt-10 flex break-inside-avoid flex-col gap-6 border-t border-[#ddddee] pt-6 sm:flex-row sm:items-end sm:justify-between print:flex-row print:justify-between">
          <div className="text-sm">
            {invoice.notes && (
              <>
                <p className="font-bold">Terms or notes</p>
                <p className="mt-1 max-w-sm whitespace-pre-line text-[#5b6480]">{invoice.notes}</p>
              </>
            )}
            <p className="mt-4 text-[#5b6480]">
              Thank you for choosing {business.name} ·{" "}
              <a href={business.websiteUrl} className="text-[#034795]">{business.websiteLabel}</a>
            </p>
          </div>
          <div className="shrink-0 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt="QR code that opens this invoice" className="mx-auto h-28 w-28" />
            <p className="mt-1 text-xs text-[#5b6480]">Scan to view &amp; download</p>
          </div>
        </footer>
      </div>
    </article>
  );
}
