# Manual invoice

- Added: admin create/edit/delete, public link, PDF download, print, QR and WhatsApp sharing.
- Checked: unit tests (5), SEO and sitemap tests, `next build` (compile mode), tsc (only the old `sharp` error), PDF and page layout with sample data.
- Checked end to end on a throwaway local MariaDB 11: create/edit/delete, permissions, public page, PDF, QR image, admin form in the browser.
- Not checked: live server, scanning the QR with a phone, the real share sheet and WhatsApp send.
- Pending: create `invoices` / `invoice_items` on the live DB after owner approval.
