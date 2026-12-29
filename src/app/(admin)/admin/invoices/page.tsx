import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo/pageMeta";
import AdminPageHeader from "@/components/admin/ui/PageHeader";
import AdminBadge from "@/components/admin/ui/Badge";
import { AdminCard } from "@/components/admin/ui/Card";
import { AdminTable, AdminTableBody, AdminTableHead, AdminTableRow, AdminTd, AdminTh } from "@/components/admin/ui/Table";
import { requireInvoiceAdmin } from "@/lib/invoice/access";
import { itemsInOrder, toInvoiceView } from "@/lib/invoice/data";
import { formatDate, formatMoney } from "@/lib/invoice/calc";
import Pagination from "./InvoicePagination";

export const metadata: Metadata = buildPageMetadata("admin.invoices");

const PAGE_SIZE = 20;
const STATUS_COLOR = { PAID: "success", PARTIAL: "warning", UNPAID: "error" } as const;

export default async function AdminInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireInvoiceAdmin();
  const total = await prisma.invoice.count();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number((await searchParams).page)) || 1));
  const rows = await prisma.invoice.findMany({
    orderBy: { seq: "desc" },
    include: itemsInOrder,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const invoices = rows.map(toInvoiceView);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Invoices"
        description="Create, print and share customer invoices"
        actions={
          <Link href="/admin/invoices/new" className="rounded-lg bg-[#034795] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#023a7a]">
            New invoice
          </Link>
        }
      />
      <AdminCard title="All invoices" desc={`${total} invoice(s)`}>
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTh>Invoice</AdminTh>
              <AdminTh>Customer</AdminTh>
              <AdminTh>Date</AdminTh>
              <AdminTh>Total</AdminTh>
              <AdminTh>Balance due</AdminTh>
              <AdminTh>Status</AdminTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {invoices.length === 0 ? (
              <AdminTableRow>
                <AdminTd colSpan={6} className="py-12 text-center text-[#5b6480]">No invoices yet.</AdminTd>
              </AdminTableRow>
            ) : (
              invoices.map((inv) => (
                <AdminTableRow key={inv.id}>
                  <AdminTd>
                    <Link href={`/admin/invoices/${inv.id}`} className="font-mono font-semibold text-[#034795] hover:underline">
                      {inv.number}
                    </Link>
                  </AdminTd>
                  <AdminTd>
                    <p className="font-medium text-[#001353]">{inv.customerName}</p>
                    {inv.customerPhone && <p className="text-xs text-[#5b6480]">{inv.customerPhone}</p>}
                  </AdminTd>
                  <AdminTd className="whitespace-nowrap">{formatDate(inv.issueDate)}</AdminTd>
                  <AdminTd className="whitespace-nowrap">{formatMoney(inv.total)}</AdminTd>
                  <AdminTd className="whitespace-nowrap">{formatMoney(inv.balance)}</AdminTd>
                  <AdminTd>
                    <AdminBadge color={STATUS_COLOR[inv.status]} size="sm">{inv.status}</AdminBadge>
                  </AdminTd>
                </AdminTableRow>
              ))
            )}
          </AdminTableBody>
        </AdminTable>
        {pages > 1 && <Pagination page={page} pages={pages} />}
      </AdminCard>
    </div>
  );
}
