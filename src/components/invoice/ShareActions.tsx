"use client";

import { useEffect } from "react";
import { showToast } from "@/components/ui";
import { whatsappDigits } from "@/lib/invoice/calc";

const BUTTON =
  "inline-flex cursor-pointer items-center justify-center rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-[#3d4766] ring-1 ring-inset ring-[#d0d5dd] transition hover:bg-[#f9fafb]";

interface ShareActionsProps {
  token: string;
  number: string;
  url: string;
  businessName: string;
  /** Admin view only: send WhatsApp straight to the customer. */
  customerPhone?: string | null;
  /** Admin view prints via the public page, so the panel chrome is not printed. */
  printInNewTab?: boolean;
}

export default function ShareActions({ token, number, url, businessName, customerPhone, printInNewTab }: ShareActionsProps) {
  const message = `Invoice ${number} from ${businessName}\nView or download: ${url}`;

  // ?print=1 (the admin "Print" link) opens the print dialog once loaded.
  useEffect(() => {
    if (printInNewTab || new URLSearchParams(window.location.search).get("print") !== "1") return;
    const print = () => window.print();
    if (document.readyState === "complete") {
      const timer = window.setTimeout(print, 300);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", print, { once: true });
    return () => window.removeEventListener("load", print);
  }, [printInNewTab]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied", "success");
    } catch {
      showToast("Could not copy — select the link and copy it manually", "error");
    }
  };

  const whatsapp = () => {
    window.open(`https://wa.me/${whatsappDigits(customerPhone ?? null)}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  // Shares the QR image itself where the device supports it, else downloads it.
  const shareQr = async () => {
    try {
      const res = await fetch(`/invoice/${token}/qr`);
      if (!res.ok) throw new Error();
      const file = new File([await res.blob()], `${number}-qr.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Invoice ${number}`, text: message });
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return; // share sheet closed
      showToast("Could not share the QR code", "error");
    }
  };

  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <a href={`/invoice/${token}/pdf`} className="inline-flex items-center justify-center rounded-lg bg-[#034795] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#023a7a]">
        Download PDF
      </a>
      {printInNewTab ? (
        <a href={`/invoice/${token}?print=1`} target="_blank" rel="noopener noreferrer" className={BUTTON}>Print</a>
      ) : (
        <button type="button" onClick={() => window.print()} className={BUTTON}>Print</button>
      )}
      <button type="button" onClick={copyLink} className={BUTTON}>Copy link</button>
      <button type="button" onClick={whatsapp} className={BUTTON}>WhatsApp</button>
      <button type="button" onClick={shareQr} className={BUTTON}>Share QR code</button>
    </div>
  );
}
