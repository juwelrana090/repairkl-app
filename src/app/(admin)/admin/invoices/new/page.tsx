import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/pageMeta";
import AdminPageHeader from "@/components/admin/ui/PageHeader";
import { requireInvoiceAdmin } from "@/lib/invoice/access";
import { addDays, DEFAULT_DUE_DAYS, DEFAULT_INVOICE_NOTES, todayInMalaysia } from "@/lib/invoice/calc";
import { getInvoiceFormOptions } from "@/lib/invoice/formOptions";
import InvoiceForm from "../InvoiceForm";

export const metadata: Metadata = buildPageMetadata("admin.invoices-new");

export default async function NewInvoicePage() {
  await requireInvoiceAdmin();
  const options = await getInvoiceFormOptions();
  const today = todayInMalaysia();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="New invoice"
        breadcrumbs={[{ label: "Invoices", href: "/admin/invoices" }, { label: "New" }]}
      />
      <InvoiceForm
        options={options}
        initial={{
          customerName: "",
          customerPhone: "",
          customerAddress: "",
          issueDate: today,
          dueDate: addDays(today, DEFAULT_DUE_DAYS),
          paidAmount: "0",
          notes: DEFAULT_INVOICE_NOTES,
          items: [{ title: "", description: "", quantity: "1", unitPrice: "" }],
        }}
      />
    </div>
  );
}
