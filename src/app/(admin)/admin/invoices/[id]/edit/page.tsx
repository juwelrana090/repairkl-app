import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo/pageMeta";
import AdminPageHeader from "@/components/admin/ui/PageHeader";
import { requireInvoiceAdmin } from "@/lib/invoice/access";
import { itemsInOrder, toInvoiceView } from "@/lib/invoice/data";
import { getInvoiceFormOptions } from "@/lib/invoice/formOptions";
import InvoiceForm from "../../InvoiceForm";

export const metadata: Metadata = buildPageMetadata("admin.invoices-edit");

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireInvoiceAdmin();
  const { id } = await params;
  const row = await prisma.invoice.findUnique({ where: { id }, include: itemsInOrder });
  if (!row) notFound();
  const invoice = toInvoiceView(row);
  const options = await getInvoiceFormOptions();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={`Edit ${invoice.number}`}
        breadcrumbs={[
          { label: "Invoices", href: "/admin/invoices" },
          { label: invoice.number, href: `/admin/invoices/${id}` },
          { label: "Edit" },
        ]}
      />
      <InvoiceForm
        invoiceId={id}
        options={options}
        initial={{
          customerName: invoice.customerName,
          customerPhone: invoice.customerPhone ?? "",
          customerAddress: invoice.customerAddress ?? "",
          issueDate: invoice.issueDate,
          dueDate: invoice.dueDate,
          paidAmount: String(invoice.paid),
          notes: invoice.notes ?? "",
          items: invoice.items.map((i) => ({
            title: i.title,
            description: i.description ?? "",
            quantity: String(i.quantity),
            unitPrice: String(i.unitPrice),
          })),
        }}
      />
    </div>
  );
}
