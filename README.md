# Sophie Portfolio

A responsive React and Vite portfolio for Sophie NYIRAMIGISHA, with a Supabase-powered admin dashboard and a server-side AI chat endpoint.

## Run locally

1. Install Node.js 20.19+ and run `npm install`.
2. Copy `.env.example` to `.env`.
3. Run `npm run dev`. The Vite website and the local API server start together.

The portfolio keeps its featured content available without Supabase configuration. The contact form and dashboard display setup guidance until Supabase is configured. Sophie AI returns a clear setup message until a server-side AI key is set.

## Supabase setup

1. Create a Supabase project and enable Email authentication. Create one administrator account, then disable public signups.
2. Copy `.env.example` to `.env`, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the project's Connect/API settings. The publishable key is safe for browser use; never put a secret or service-role key in a `VITE_*` variable.
3. Review and run `supabase/migrations/202612220001_portfolio.sql` in the Supabase SQL Editor. It creates projects, blogs, and contact message tables, seeds the existing featured projects and posts, and enables RLS policies.
4. Set the administrator's `app_metadata` to `{"role":"admin"}` using a trusted server-side Supabase admin tool. Never set this in user-editable metadata. Then sign out and back in so the new role appears in the access token.

The migration makes projects and blogs public to read, permits only admins to change them, permits visitors to insert validated contact messages, and permits only admins to read those messages. Contact messages cannot be updated or deleted through the browser API.

## Sophie AI

Set `AI_API_KEY` in the server's environment (in `.env` for local development). The key is read only by the Node server and must not use a `VITE_` prefix. `AI_API_URL` and `AI_MODEL` can optionally select a compatible chat-completions provider and model. The API validates message history, limits requests, and does not return provider credentials or raw provider errors to the browser.

For production, build the frontend with `npm run build` and run the Node server with `npm start`; it serves the built site and `/api/chat` from the same origin. Configure the same environment variables in your hosting provider. If you host the static site separately, deploy the server separately and set up a same-origin proxy for `/api`.

## Checks

```powershell
npm run lint
npm run build
```

The CV download is a printable HTML document. Replace `public/sophie-cv.html` with an up-to-date PDF when a final PDF resume is available.
