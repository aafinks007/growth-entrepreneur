# Aafin K S – Portfolio (growth-entrepreneur)

React + Vite site deployed on Vercel. Content is managed from `/admin` (Supabase).

## Run locally
```
npm install
npm run dev      # local preview
npm run build    # production build (what Vercel runs)
```

## Deploy
Push to `main` on GitHub (aafinks007/growth-entrepreneur). Vercel builds and deploys automatically.

## Admin features
- **Uploads are compressed automatically**: images become WebP (max 1920px); videos over 4 MB are
  converted to H.264 MP4 (max 1280px) in the browser before upload. If compression fails the
  original file is uploaded. Code: `src/lib/compressMedia.js`, hooked in `src/supabaseClient.js`.
- **AI Assistant on/off**: Admin → AI Assistant → "Show AI Assistant on website" (stored in the
  `settings` table as `show_ai_assistant`). Hidden by default.

## AI chat API
`api/chat.js` (Vercel function at `/api/chat`). Set `GEMINI_API_KEY` in
Vercel → Project → Settings → Environment Variables. Never commit `.env`.

## Structure
- `src/pages` – public pages and `/admin`
- `src/components` – shared UI (`Admin/` = admin panel sections, `LazyMedia.jsx` = lazy images/videos)
- `src/lib` – helpers (media compression, site settings)
- `public` – logo, favicon, AI avatars
