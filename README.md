# Sainaty's Stays — Men's PG & Hostel Website

A responsive static HTML/CSS/JavaScript site with Supabase database/auth/storage integration, booking enquiries, an admin dashboard, WhatsApp links and Google Maps directions.

## Included
- `index.html` — public customer website
- `admin.html` — private admin sign-in and management dashboard
- `css/style.css`, `css/admin.css` — separate stylesheets
- `js/config.js` — the only configuration file you need to edit
- `js/app.js`, `js/admin.js` — separate JavaScript
- `supabase/schema.sql` — tables, RLS policies and Storage bucket setup

## 1. Configure Supabase
1. Create a project at https://supabase.com.
2. Open **Project Settings → API**. Copy the Project URL and the `anon` / publishable public key.
3. Put those two values in `js/config.js`, replacing the `PASTE_...` placeholders. Never use the `service_role` / secret key in browser code.
4. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and run it.
5. In **Authentication → Users**, create an admin user with email and a strong password. Disable public sign-ups in Authentication settings if you do not need them.
6. Copy the admin user's UUID from Authentication → Users.
7. In SQL Editor run this, replacing the UUID:
   ```sql
   insert into public.admin_users(user_id)
   values ('PASTE-ADMIN-USER-UUID-HERE');
   ```
   Only UUIDs added to `admin_users` can use the dashboard data. Do not add ordinary customers.
8. In **Storage → hostel-media**, upload room photos. Copy each public URL into the room's `Photo URL` field in the admin dashboard. The bucket is public-read; writes are restricted by the SQL policies.

## 2. Set your hostel details
Edit `js/config.js`:
- `whatsappNumber`: the HOSTEL BUSINESS WhatsApp number (not the visitor phone field), country code + number, digits only. Example format: `919876543210` (replace with your actual business number). If Supabase is not configured but WhatsApp is, the enquiry form opens WhatsApp with the visitor's enquiry pre-filled; the visitor must tap Send in WhatsApp. If neither is configured, the form explains what is missing.
- `address`: complete public address.
- `mapQuery`: same full address for the embedded map and directions.
- `hostelName`: public brand name.
Update website copy, facilities, images and room details in `index.html` to match the actual property. The default content is starter copy; verify every facility before publishing.

## 3. Run locally
Use VS Code with the Live Server extension, or run:
```bash
python3 -m http.server 5500
```
Then visit `http://localhost:5500`. Open `admin.html` for the dashboard.

## 4. Deploy free with Netlify + GitHub
1. Create a GitHub repository and upload the project files (keep the folder structure).
2. In Netlify choose **Add new site → Import an existing project** and connect GitHub.
3. Select the repository. Build command: leave blank. Publish directory: `.` (or the project root).
4. Deploy. Netlify will provide a temporary `*.netlify.app` URL.
5. Test the customer enquiry form and admin sign-in on the deployed URL.
6. Add a custom domain later in Netlify **Domain management → Add a domain**. At your domain registrar, apply the exact DNS records Netlify shows. Wait for DNS verification, then enable/confirm HTTPS in Netlify.

## 5. Test before launch
- Test on a phone and desktop.
- Submit a real test enquiry; confirm it appears in Supabase → Table Editor → enquiries and the admin dashboard.
- Confirm a non-admin cannot read enquiries, residents or payments.
- Confirm admin can add/publish rooms and manage records.
- Test WhatsApp opens the correct business chat and Google Maps opens the correct address.
- Replace all starter photos/copy and confirm you have permission to use the photos.
- Do not store card details or sensitive identity documents in these tables. For actual online payments, use a trusted payment provider and verify payments server-side with signed webhooks; this starter project only records payment entries manually.

## Security notes
- The browser uses only the Supabase anon/publishable key; RLS is essential and enabled in the supplied SQL.
- Never expose a Supabase service-role key, database password or payment secret in HTML/JS.
- Admin dashboard authentication is Supabase Auth; the SQL allowlist gates all admin data access.
- Add CAPTCHA / rate limiting or a server-side form endpoint before public production launch to reduce spam. Validate contact details and moderate enquiry submissions.
- Review local privacy, tax and accommodation requirements before collecting resident/payment information.

## Important
This is a functional starter implementation, not a complete property-management or accounting product. Admin can manage enquiries, rooms, residents and payment records. Payment processing, automated receipts, room allocation workflows, resident login, image upload UI and notification automation are not included.
