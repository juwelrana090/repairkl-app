import { NextResponse } from "next/server";
import { renderInvoicePdf } from "@/components/invoice/InvoicePdf";
import { getInvoiceDocument } from "@/lib/invoice/data";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const doc = await getInvoiceDocument({ token });
  if (!doc) return new NextResponse("Invoice not found", { status: 404 });

  const pdf = await renderInvoicePdf(doc);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${doc.invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
