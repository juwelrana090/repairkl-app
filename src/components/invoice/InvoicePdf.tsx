import { readFile } from "fs/promises";
import path from "path";
import { Document, Image, Link, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate, formatMoney } from "@/lib/invoice/calc";
import type { InvoiceDocumentData } from "@/lib/invoice/data";

// Server-only. Same layout as InvoiceDocument.tsx, with selectable text.
// The built-in Helvetica covers Latin scripts only.

const INK = "#001353";
const PRIMARY = "#034795";
const MUTED = "#5b6480";
const BORDER = "#ddddee";
const BOLD = "Helvetica-Bold";

const s = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 40, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 10, color: INK, lineHeight: 1.4 },
  bar: { position: "absolute", top: 0, left: 0, right: 0, height: 8, backgroundColor: PRIMARY },
  row: { flexDirection: "row", justifyContent: "space-between" },
  muted: { color: MUTED },
  bold: { fontFamily: BOLD },
  logo: { width: 54, height: 54, marginRight: 12 },
  company: { flexDirection: "row", maxWidth: 340 },
  companyName: { fontFamily: BOLD, fontSize: 16, lineHeight: 1.2, marginBottom: 2 },
  link: { color: PRIMARY, textDecoration: "none" },
  title: { fontFamily: BOLD, fontSize: 28, lineHeight: 1, color: PRIMARY },
  rule: { borderBottomWidth: 1, borderBottomColor: BORDER, marginVertical: 18 },
  label: { fontFamily: BOLD, fontSize: 8, color: "#fb6f27", marginBottom: 3 },
  customer: { fontFamily: BOLD, fontSize: 12 },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", marginBottom: 2 },
  metaKey: { fontFamily: BOLD, width: 70 },
  metaValue: { width: 70, textAlign: "right" },
  head: { flexDirection: "row", backgroundColor: INK, color: "#ffffff", fontFamily: BOLD, paddingVertical: 8, marginTop: 24 },
  line: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 8 },
  cDesc: { flex: 1, paddingHorizontal: 8 },
  cQty: { width: 50, textAlign: "right" },
  cPrice: { width: 85, textAlign: "right" },
  cAmount: { width: 95, textAlign: "right", paddingRight: 8 },
  totals: { width: 220, marginTop: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 8, paddingVertical: 2 },
  balance: { flexDirection: "row", justifyContent: "space-between", backgroundColor: INK, color: "#ffffff", fontFamily: BOLD, padding: 8, marginTop: 6 },
  stamp: { marginTop: 24, marginLeft: 30, borderWidth: 3, borderColor: "#1a8f5c", borderRadius: 6, paddingHorizontal: 16, paddingVertical: 6, transform: "rotate(-12deg)" },
  stampText: { fontFamily: BOLD, fontSize: 24, lineHeight: 1, color: "#1a8f5c" },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderTopWidth: 1, borderTopColor: BORDER, marginTop: 30, paddingTop: 16 },
  notes: { maxWidth: 340 },
  qrBox: { alignItems: "center" },
  qr: { width: 90, height: 90 },
});

function InvoicePdf({ invoice, business, qrDataUrl, logo }: InvoiceDocumentData & { logo: Buffer }) {
  return (
    <Document title={`Invoice ${invoice.number}`} author={business.name}>
      <Page size="A4" style={s.page}>
        <View style={s.bar} fixed />
        <View style={s.row}>
          <View style={s.company}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={{ data: logo, format: "png" }} style={s.logo} />
            <View style={{ maxWidth: 270 }}>
              <Text style={s.companyName}>{business.name}</Text>
              {business.tagline && <Text style={s.muted}>{business.tagline}</Text>}
              {business.addressLines.map((line) => <Text key={line} style={s.muted}>{line}</Text>)}
              <Text style={s.muted}>{business.phone}</Text>
              <Text style={s.muted}>{business.email}</Text>
              <Link src={business.websiteUrl} style={s.link}>{business.websiteLabel}</Link>
            </View>
          </View>
          <Text style={s.title}>INVOICE</Text>
        </View>

        <View style={s.rule} />

        <View style={s.row}>
          <View style={{ maxWidth: 260 }}>
            <Text style={s.label}>BILL TO</Text>
            <Text style={s.customer}>{invoice.customerName}</Text>
            {invoice.customerAddress && <Text style={s.muted}>{invoice.customerAddress}</Text>}
            {invoice.customerPhone && <Text style={s.muted}>{invoice.customerPhone}</Text>}
          </View>
          <View>
            {[
              ["Invoice #", invoice.number],
              ["Date", formatDate(invoice.issueDate)],
              ["Due date", formatDate(invoice.dueDate)],
            ].map(([key, value]) => (
              <View key={key} style={s.metaRow}>
                <Text style={s.metaKey}>{key}</Text>
                <Text style={s.metaValue}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.head}>
          <Text style={s.cDesc}>Description</Text>
          <Text style={s.cQty}>QTY</Text>
          <Text style={s.cPrice}>Price</Text>
          <Text style={s.cAmount}>Amount</Text>
        </View>
        {invoice.items.map((item, i) => (
          <View key={i} style={s.line} wrap={false}>
            <View style={s.cDesc}>
              <Text style={s.bold}>{item.title}</Text>
              {item.description && <Text style={s.muted}>{item.description}</Text>}
            </View>
            <Text style={s.cQty}>{item.quantity}</Text>
            <Text style={s.cPrice}>{formatMoney(item.unitPrice)}</Text>
            <Text style={s.cAmount}>{formatMoney(item.amount)}</Text>
          </View>
        ))}

        <View style={s.row} wrap={false}>
          <View>
            {invoice.status === "PAID" && (
              <View style={s.stamp}><Text style={s.stampText}>PAID</Text></View>
            )}
          </View>
          <View style={s.totals}>
            <View style={s.totalRow}><Text>Subtotal</Text><Text>{formatMoney(invoice.total)}</Text></View>
            <View style={[s.totalRow, s.bold]}><Text>Total</Text><Text>{formatMoney(invoice.total)}</Text></View>
            <View style={s.totalRow}><Text>Paid</Text><Text>{formatMoney(invoice.paid)}</Text></View>
            <View style={s.balance}><Text>BALANCE DUE</Text><Text>{formatMoney(invoice.balance)}</Text></View>
          </View>
        </View>

        <View style={s.footer} wrap={false}>
          <View style={s.notes}>
            {invoice.notes && (
              <>
                <Text style={s.bold}>Terms or notes</Text>
                <Text style={s.muted}>{invoice.notes}</Text>
              </>
            )}
            <Text style={[s.muted, { marginTop: 10 }]}>
              Thank you for choosing {business.name} · <Link src={business.websiteUrl} style={s.link}>{business.websiteLabel}</Link>
            </Text>
          </View>
          <Link src={invoice.publicUrl}>
            <View style={s.qrBox}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={qrDataUrl} style={s.qr} />
              <Text style={[s.muted, { fontSize: 8 }]}>Scan to view & download</Text>
            </View>
          </Link>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(data: InvoiceDocumentData): Promise<Buffer> {
  const logo = await readFile(path.join(process.cwd(), "public/images/logo/android-chrome-192x192.png"));
  return renderToBuffer(<InvoicePdf {...data} logo={logo} />);
}
