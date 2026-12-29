import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invoiceQrDataUrl, publicInvoiceUrl } from "@/lib/invoice/data";

export const dynamic = "force-dynamic";

/** The invoice's QR code as a standalone PNG, for sharing on its own. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await prisma.invoice.findUnique({ where: { token }, select: { id: true } });
  if (!found) return new NextResponse("Invoice not found", { status: 404 });

  const dataUrl = await invoiceQrDataUrl(publicInvoiceUrl(token), 720);
  return new NextResponse(new Uint8Array(Buffer.from(dataUrl.split(",")[1], "base64")), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
