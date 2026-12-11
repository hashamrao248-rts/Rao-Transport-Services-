RAO TRANSPORT SERVICES — WEBSITE PROJECT
========================================

WHAT'S INCLUDED
- index.html: one-page public website and booking form
- admin.html: private admin sign-in and fleet manager
- config.js: public Supabase URL/key and contact details
- supabase-schema.sql: database, security policies and photo storage setup
- styles.css / admin.css / app.js / admin.js: design and functionality

IMPORTANT SECURITY
- No admin password is stored in website files.
- Do not put a Supabase service_role key in config.js.
- The anon/public key is intended for browser use; database access is restricted by SQL Row Level Security.
- Only the user UUID added to admin_users can manage fleet/contact details.
- Keep your Supabase account password private and enable 2-factor authentication.

SETUP BEFORE DEPLOYMENT
1. Create a free project at https://supabase.com/
2. In Supabase, open SQL Editor, paste all of supabase-schema.sql and run it.
3. Go to Authentication > Users and create/invite your own admin user with your email and a strong password.
   If the dashboard sends an invitation, complete it first.
4. Copy the user's UUID from Authentication > Users.
5. In SQL Editor run:
   insert into public.admin_users(user_id) values ('PASTE-YOUR-USER-UUID');
6. Open Project Settings > API (or Data API / API Keys depending on dashboard layout).
   Copy Project URL and the anon/public key (NOT service_role / secret).
7. Edit config.js:
   supabaseUrl: "https://YOUR-PROJECT.supabase.co",
   supabaseAnonKey: "YOUR-ANON-PUBLIC-KEY"
   Keep your WhatsApp number in international format without + or spaces:
   923265913619
8. Save the files.

DEPLOY TO VERCEL
1. Create/login at https://vercel.com/
2. Install GitHub Desktop or use GitHub website to create a new private repository.
3. Upload all files in this folder to the repository root (not inside another nested folder).
4. In Vercel choose Add New > Project, import that GitHub repository.
5. Framework Preset: Other. Build Command: leave blank. Output Directory: . (or leave default if Vercel detects static files).
6. Click Deploy. Vercel will provide a .vercel.app website address.
7. Test the public booking form and open /admin.html to sign in.

ADMIN USE
- Open yourwebsite.vercel.app/admin.html
- Sign in with the email/password you created in Supabase.
- Add/edit/delete vehicles and upload photos from your phone gallery.
- Save contact details in the admin panel.

NOTES
- This is a booking-request website; the form opens WhatsApp with the details. It does not take online payments or automatically confirm bookings.
- Vehicle photos can be changed in the admin panel. The initial fleet cards use sample web photos until you upload your actual fleet photos.
- Check all contact details and vehicle information before sharing the site with customers.
- If you later change config.js, redeploy the project.


UPDATE NOTES (December 2026)
- Fixed a JavaScript syntax error in app.js that stopped all public-site JavaScript from running.
- Public site now loads active vehicles and contact settings from Supabase and applies the saved homepage hero image.
- Admin contact settings now include an optional homepage banner photo upload.
- Before deploying this updated version, run supabase-migration-homepage-image.sql once in Supabase SQL Editor.
- Then upload/commit all updated project files to GitHub and redeploy on Vercel.
