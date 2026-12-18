VASTU — Website project (COD starter)

ISME KYA HAI
- Preview mode: index.html?preview=1 (sample products only; no real orders)
- Admin product photo upload from phone (Supabase Storage bucket: product-images)
- Responsive VASTU storefront
- Product search and category filter
- Cart and COD checkout
- Admin login, product add/edit/delete, orders view, contact/settings
- Supabase database schema with Row Level Security policies

IMPORTANT — YE ZIP ABHI LIVE WEBSITE NAHI HAI.
Live karne ke liye adult account holder ko hosting + Supabase project connect karna hoga.
Is starter mein real online payment gateway abhi integrated nahi hai. COD flow included hai.
Customer order data personal information hai; publish karne se pehle policies, privacy notice,
delivery/return terms aur security testing zaroor karein. Is starter ko audited production
e-commerce system na samjhein.

STEP 1 — SUPABASE (adult ki madad se)
1. Supabase par adult apne control mein project banaye.
2. SQL Editor mein database_schema.sql ka poora SQL run kare.
3. Authentication > Users mein admin email create/invite kare; secure password adult set kare.
4. Us admin user ka UUID copy karke SQL Editor mein ye query run kare:
   insert into public.admins(user_id) values ('PASTE-ADMIN-USER-UUID');
5. Project Settings > API se Project URL aur anon/public key lein.
6. SQL schema mein product-images public bucket aur admin-only upload policies bhi included hain.
7. config.js mein SUPABASE_URL aur SUPABASE_ANON_KEY replace karein.
   Sirf anon/public key. service_role key kabhi bhi config.js ya chat mein nahi.

STEP 2 — WEBSITE HOSTING
1. Adult GitHub account banaye/khole aur is ZIP ke files ek new repository mein upload kare.
2. Hosting provider (e.g. GitHub Pages) mein repository se static site publish kare.
3. Agar GitHub Pages use karte hain: repository Settings > Pages > Deploy from branch > main > /(root) > Save.
4. Publish hone ke baad jo URL provider dikhaye wahi public website link hoga.
5. GitHub Pages public website ke liye theek hai; production commerce ke liye security, privacy,
   backups, monitoring, domain and legal requirements ko separately review karna chahiye.

STEP 3 — FIRST ADMIN LOGIN
1. Live website kholein, neeche "Store admin" dabayein.
2. Supabase Auth admin email/password se login karein.
3. Product add karein: name, price, category, image URL, description.
4. Settings mein WhatsApp number aur COD setting update karein.
5. Test order place karke Admin > Orders mein check karein. Test data delete karein.

IMAGE NOTE
Admin Product form mein phone se image file upload kar sakte hain (max 5 MB). Supabase Storage bucket
product-images schema ke SQL se banega. Photo URL ka alternative bhi diya gaya hai.

PAYMENT NOTE
Online payment switch jaan-boojhkar disabled hai. Payment provider integration, server-side order
verification, webhook signature verification, refund process aur adult-owned verified merchant
account ke bina online payment enable na karein. UPI PIN, OTP, bank password ya card details
website/admin notes/chat mein kabhi na daalein.

CONTACT NOTE
Pehle diya gaya WhatsApp number public website par dikh sakta hai. Publish karne se pehle confirm
karein ki number business ke liye use karna safe/approved hai; Settings se badla ja sakta hai.

LEGAL / CUSTOMER CARE
Before launch, add actual shipping fees, delivery areas, return/refund policy, privacy policy,
terms, business contact and applicable tax/business details. Never claim products or delivery
guarantees that are not confirmed.


PREVIEW KAISE DEKHEIN
- index.html ko browser mein kholein aur URL ke end mein ?preview=1 lagayein.
- Sample products sirf design preview ke liye hain; ye real inventory ya real prices nahi hain.
- Preview mode mein order placement aur admin login jaan-boojhkar band hain.

IMPORTANT PRICE / ORDER SAFETY
Current starter public COD form se order request save karta hai. Before taking real payments or
orders at scale, server-side price validation, rate limiting, privacy/terms, backups and security
review are still required. Do not enable online payments until a verified adult-owned merchant
account and server-side gateway/webhook verification are implemented.
