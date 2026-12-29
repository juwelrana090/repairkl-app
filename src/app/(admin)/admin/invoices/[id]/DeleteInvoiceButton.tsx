"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/ui";
import AdminButton from "@/components/admin/ui/Button";
import AdminModal from "@/components/admin/ui/Modal";

export default function DeleteInvoiceButton({ id, number }: { id: string; number: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    const res = await fetch(`/api/admin/invoices/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Could not delete the invoice", "error");
      setBusy(false);
      return;
    }
    showToast(`${number} deleted`, "success");
    router.push("/admin/invoices");
    router.refresh();
  };

  return (
    <>
      <AdminButton variant="danger" onClick={() => setOpen(true)}>Delete</AdminButton>
      <AdminModal isOpen={open} onClose={() => setOpen(false)} className="max-w-md">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-[#001353]">Delete {number}?</h3>
          <p className="mt-2 text-sm text-[#5b6480]">
            The invoice is removed permanently and the link and QR code sent to the customer stop working.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <AdminButton variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</AdminButton>
            <AdminButton variant="danger" disabled={busy} onClick={remove}>{busy ? "Deleting…" : "Delete invoice"}</AdminButton>
          </div>
        </div>
      </AdminModal>
    </>
  );
}
