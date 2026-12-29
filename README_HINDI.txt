VASTU — COMPLETE STORE PROJECT (Supabase + static hosting)

FILES
- index.html, styles.css, app.js: storefront, cart, checkout, customer order history, admin panel
- config.js: Supabase project URL + publishable/anon key only
- database_schema.sql: tables, RLS, storage buckets and customer order lookup function

FEATURES IN THIS BUILD
- Product list, search, categories, details gallery, multiple photos and videos
- Cart quantity +/- , remove, local auto-save across reloads
- COD checkout, delivery fee and minimum order settings
- Customer My Orders on the same browser/device using a private random tracking token
- Admin login, product add/edit/hide/delete, media upload/remove, order list/status updates
- Settings: WhatsApp, email, store address, delivery fee, minimum order, announcement, COD toggle
- Mobile navigation and GPS address helper with Google Maps link
- Online payment switch remains locked OFF because no gateway/server webhook has been integrated

INSTALL / UPDATE
1. BACK UP the current GitHub repository and Supabase project first. Do not delete existing product rows or buckets.
2. Review database_schema.sql, then run the complete SQL in Supabase SQL Editor. It uses CREATE IF NOT EXISTS / ALTER ADD COLUMN and policy replacements.
3. Supabase Auth: create the store admin user. Copy its Auth UUID and run: INSERT INTO public.admins(user_id) VALUES ('YOUR-AUTH-UUID') ON CONFLICT DO NOTHING;
4. Confirm config.js contains the correct project URL and publishable/anon key. Never use service_role/secret keys in browser files.
5. Upload/replace all six project files in the GitHub Pages repository root.
6. Test with a small sample product and a test COD order before sharing the store publicly.

IMPORTANT LIMITS / PRODUCTION CHECKS
- My Orders is device/browser-specific. Clearing browser storage or changing devices loses its local token; customers should keep their order reference. A full account-based order portal needs customer authentication/OTP.
- GPS requires HTTPS and user permission. Customers can always type the address manually. Google Maps opens the captured coordinates.
- COD checkout inserts the submitted cart total. For real commerce, add server-side price recalculation, spam/rate limiting and validation before accepting real orders.
- Online payment is intentionally disabled. It requires an adult-owned verified merchant account, server-side order creation, signed webhook verification, refunds and reconciliation. Do not enter UPI PIN, OTP, bank password or gateway secret in this website.
- Public customer data privacy, shipping, cancellation, returns/refunds, delivery charges, contact and tax/legal information must be reviewed before launch.
- This package has been code-reviewed and syntax-checked, but it cannot be confirmed live until SQL is run and the website is tested against your actual Supabase project.
