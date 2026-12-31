# Cloudflare migration (staging)

This branch is a migration candidate; the main GitHub Pages application and Supabase workspace are unchanged.

- Worker: sowers-crm
- D1 binding: DB -> sowers-db
- Schema: sowers_workspace(id TEXT PK, version INTEGER, payload TEXT, updated_at TEXT)
- Enable Cloudflare Access for the Worker only, not account-wide. Limit policy to approved Linh and Vân emails and enable email one-time PIN.
- Set ALLOWED_EMAILS in Worker environment variables to the approved comma-separated emails (never in this public repository).
- After authenticating, import the latest JSON export from the old Sowers application. The initial import refuses to overwrite a populated workspace; subsequent updates require matching versions.
- Test unauthenticated access denial and authorized access, compare booking/payment/expense/material/capital counts and amounts with the source, and verify concurrent saves before retiring the old app.
- Do not delete Supabase or change GitHub Pages until migration is verified.
