# YUHOM v2

A responsive landing page for a Philippine digital studio, with service examples, a monthly opportunity calculator, an interactive automation demo, sample PHP project estimates and a team inquiry dashboard.

## Run locally

Install Node.js 20 or newer. Copy .env.example to .env and set ADMIN_PASSWORD to a team dashboard password. Run npm start and open http://localhost:3000. The dashboard is at /dashboard and the brand guide is at /brand.

## Email delivery

Set RESEND_API_KEY, INQUIRY_EMAIL and FROM_EMAIL in .env to enable notification emails through Resend. FROM_EMAIL must use a sender verified with your email provider. Without these settings, inquiries are still saved and the dashboard labels email as not configured. Never commit .env or the data directory.

## Storage and deployment

Inquiries are stored as JSON files under data/inquiries. Use persistent storage and backups in deployment. The dashboard session is held in server memory and expires after eight hours or when the server restarts. For production, serve over HTTPS and set NODE_ENV=production so the session cookie uses Secure. Configure your hosting environment variables and persistent volume before accepting real inquiries. This single-instance implementation needs shared storage and session handling if scaled to multiple instances.

## Checks

Run npm test for the automated server checks. The calculator and estimates are illustrative and do not guarantee sales or final prices. Update the sample ranges in public/app.js when approved pricing is available.

## Social profiles

Edit the `url` values in `public/social-links.js` to add your full HTTPS profile links. Empty entries appear as “Soon” and cannot be clicked. Remove any platforms you do not use.
