import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getInvoiceAdmin } from "@/lib/invoice/access";
import { invoiceSchema } from "@/lib/invoice/schema";

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Context) {
  if (!(await getInvoiceAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const parsed = invoiceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid invoice" }, { status: 400 });
  }
  const { items, issueDate, dueDate, ...data } = parsed.data;

  const exists = await prisma.invoice.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  // The share token and number never change, so links already sent keep working.
  await prisma.invoice.update({
    where: { id },
    data: {
      ...data,
      issueDate: new Date(issueDate),
      dueDate: new Date(dueDate),
      items: { deleteMany: {}, create: items.map((item, sortOrder) => ({ ...item, sortOrder })) },
    },
  });
  return NextResponse.json({ id });
}

export async function DELETE(_req: Request, { params }: Context) {
  if (!(await getInvoiceAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { count } = await prisma.invoice.deleteMany({ where: { id } });
  if (count === 0) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
