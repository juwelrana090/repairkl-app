import { prisma } from "@/lib/prisma";
import { SITE, SITE_URL } from "@/lib/seo/site";
import { PHONE_DISPLAY } from "@/lib/whatsapp";

export interface BusinessInfo {
  name: string;
  tagline: string | null;
  phone: string;
  email: string;
  addressLines: string[];
  websiteUrl: string;
  websiteLabel: string;
}

/**
 * Company block printed on invoices. Read live from Admin → Settings
 * (site_settings row 1); the code defaults only fill fields left empty there.
 */
export async function getBusinessInfo(): Promise<BusinessInfo> {
  const s = await prisma.siteSetting.findUnique({ where: { id: 1 } });

  let addressLines = [
    s?.addressLine,
    [s?.city, s?.postalCode].filter(Boolean).join(" "),
    s?.region,
    s?.countryCode === "MY" ? "Malaysia" : s?.countryCode,
  ].filter((line): line is string => Boolean(line));

  if (addressLines.length === 0) {
    addressLines = [`${SITE.address.locality} ${SITE.address.postalCode}`, "Malaysia"];
  }

  return {
    name: s?.siteName || SITE.name,
    tagline: s?.tagline || SITE.tagline,
    phone: s?.phoneDisplay || s?.phone || PHONE_DISPLAY,
    email: s?.email || SITE.email,
    addressLines,
    websiteUrl: SITE_URL,
    websiteLabel: SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, ""),
  };
}
