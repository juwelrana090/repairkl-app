import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import InvoiceDocument from "@/components/invoice/InvoiceDocument";
import ShareActions from "@/components/invoice/ShareActions";
import { getInvoiceDocument } from "@/lib/invoice/data";
import { buildPageMetadata } from "@/lib/seo/pageMeta";

// Public by design (no login): the unguessable token in the URL is the key.
export const dynamic = "force-dynamic";

const load = cache((token: string) => getInvoiceDocument({ token }));

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = await load((await params).token);
  return {
    ...buildPageMetadata("invoice"),
    title: doc ? `Invoice ${doc.invoice.number}` : "Invoice not found",
    referrer: "no-referrer", // keeps the secret link out of other sites' logs
  };
}

export default async function PublicInvoicePage({ params }: Props) {
  const doc = await load((await params).token);
  if (!doc) notFound();

  return (
    <main className="min-h-screen bg-[#f5f5fa] px-3 py-6 sm:px-6 sm:py-10 print:min-h-0 print:bg-white print:p-0">
      <style>{"@page { size: A4; margin: 10mm; }"}</style>
      <div className="mx-auto mb-4 w-full max-w-[820px] print:hidden">
        <ShareActions
          token={doc.invoice.token}
          number={doc.invoice.number}
          url={doc.invoice.publicUrl}
          businessName={doc.business.name}
        />
      </div>
      <InvoiceDocument {...doc} />
    </main>
  );
}
