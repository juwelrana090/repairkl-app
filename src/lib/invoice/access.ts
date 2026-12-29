import { redirect } from "next/navigation";
import { getSession, type SessionPayload } from "@/lib/auth/session";
import { sessionIsAdminTier } from "@/lib/auth/permissionStore";

/** Invoices are money documents: ADMIN / SUPER_ADMIN only (not EDITOR). */
export async function getInvoiceAdmin(): Promise<SessionPayload | null> {
  const session = await getSession();
  return session && (await sessionIsAdminTier(session)) ? session : null;
}

export async function requireInvoiceAdmin(): Promise<SessionPayload> {
  const session = await getInvoiceAdmin();
  if (!session) redirect("/admin/dashboard");
  return session;
}
