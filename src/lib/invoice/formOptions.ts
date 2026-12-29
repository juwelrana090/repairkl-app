import { prisma } from "@/lib/prisma";

export interface ServiceOption {
  label: string;
  title: string;
  description: string;
  price: number;
}

export interface CustomerOption {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
}

export interface BookingOption {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  item: { title: string; description: string; price: number };
  paid: number;
}

export interface InvoiceFormOptions {
  services: ServiceOption[];
  customers: CustomerOption[];
  bookings: BookingOption[];
}

/** Pick-lists for the invoice form, so nothing already in the database is retyped. */
export async function getInvoiceFormOptions(): Promise<InvoiceFormOptions> {
  const [services, customers, bookings] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        name: true,
        basePrice: true,
        packages: { select: { name: true, price: true }, orderBy: { price: "asc" } },
      },
    }),
    prisma.user.findMany({
      where: { role: "CUSTOMER", isActive: true },
      orderBy: { fullName: "asc" },
      take: 500,
      select: { id: true, fullName: true, phone: true, address: true },
    }),
    prisma.booking.findMany({
      where: { status: { notIn: ["CANCELLED", "NO_SHOW"] } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        bookingCode: true,
        address: true,
        totalAmount: true,
        paymentStatus: true,
        customer: { select: { fullName: true, phone: true } },
        service: { select: { name: true } },
      },
    }),
  ]);

  return {
    services: services.flatMap((s) => [
      { label: s.name, title: s.name, description: "", price: Number(s.basePrice) },
      ...s.packages.map((p) => ({
        label: `${s.name} — ${p.name}`,
        title: s.name,
        description: p.name,
        price: Number(p.price),
      })),
    ]),
    customers: customers.map((c) => ({
      id: c.id,
      label: `${c.fullName} (${c.phone})`,
      name: c.fullName,
      phone: c.phone,
      address: c.address
        ? [c.address.street, c.address.city, c.address.state, c.address.zipCode].filter(Boolean).join(", ")
        : "",
    })),
    bookings: bookings.map((b) => {
      const total = Number(b.totalAmount);
      return {
        id: b.id,
        label: `${b.bookingCode} — ${b.customer.fullName} — ${b.service.name}`,
        name: b.customer.fullName,
        phone: b.customer.phone,
        address: b.address,
        item: { title: b.service.name, description: `Booking ${b.bookingCode}`, price: total },
        paid: b.paymentStatus === "PAID" ? total : 0,
      };
    }),
  };
}
