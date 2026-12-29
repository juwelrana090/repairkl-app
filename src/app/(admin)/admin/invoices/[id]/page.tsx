import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo/pageMeta";
import AdminPageHeader from "@/components/admin/ui/PageHeader";
import { AdminCard } from "@/components/admin/ui/Card";
import InvoiceDocument from "@/components/invoice/InvoiceDocument";
import ShareActions from "@/components/invoice/ShareActions";
import { requireInvoiceAdmin } from "@/lib/invoice/access";
import { getInvoiceDocument } from "@/lib/invoice/data";
import DeleteInvoiceButton from "./DeleteInvoiceButton";

export const metadata: Metadata = buildPageMetadata("admin.invoices-view");

export default async function AdminInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireInvoiceAdmin();
  const { id } = await params;
  const doc = await getInvoiceDocument({ id });
  if (!doc) notFound();
  const { invoice } = doc;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={invoice.number}
        breadcrumbs={[{ label: "Invoices", href: "/admin/invoices" }, { label: invoice.number }]}
        actions={
          <>
            <Link href={`/admin/invoices/${id}/edit`} className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-[#3d4766] ring-1 ring-inset ring-[#d0d5dd] hover:bg-[#f9fafb]">
              Edit
            </Link>
            <DeleteInvoiceButton id={id} number={invoice.number} />
          </>
        }
      />
      <AdminCard title="Share with customer" desc="Anyone who has this link or QR code can view and download the invoice">
        <p className="break-all rounded-lg bg-[#f9fafb] px-4 py-3 font-mono text-xs text-[#3d4766]">{invoice.publicUrl}</p>
        <ShareActions
          token={invoice.token}
          number={invoice.number}
          url={invoice.publicUrl}
          businessName={doc.business.name}
          customerPhone={invoice.customerPhone}
          printInNewTab
        />
      </AdminCard>
      <InvoiceDocument {...doc} />
    </div>
  );
}
