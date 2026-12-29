import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getInvoiceAdmin } from "@/lib/invoice/access";
import { newShareToken } from "@/lib/invoice/data";
import { invoiceSchema } from "@/lib/invoice/schema";

export async function POST(req: Request) {
  const session = await getInvoiceAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = invoiceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid invoice" }, { status: 400 });
  }
  const { items, issueDate, dueDate, ...data } = parsed.data;

  const invoice = await prisma.invoice.create({
    data: {
      ...data,
      issueDate: new Date(issueDate),
      dueDate: new Date(dueDate),
      token: newShareToken(),
      createdById: session.userId,
      items: { create: items.map((item, sortOrder) => ({ ...item, sortOrder })) },
    },
    select: { id: true },
  });
  return NextResponse.json({ id: invoice.id }, { status: 201 });
}
