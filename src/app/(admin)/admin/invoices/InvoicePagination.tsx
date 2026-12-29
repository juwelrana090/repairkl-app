"use client";

import { useRouter } from "next/navigation";
import AdminPagination from "@/components/admin/ui/Pagination";

export default function InvoicePagination({ page, pages }: { page: number; pages: number }) {
  const router = useRouter();
  return (
    <AdminPagination currentPage={page} totalPages={pages} onPageChange={(p) => router.push(`/admin/invoices?page=${p}`)} />
  );
}
