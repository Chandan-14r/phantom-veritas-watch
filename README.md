# Phantom × VERITAS Live Watchdog Surface

Exact 8-section **Phantom** rebuild (`header-navigation`, `trading-hero`, `trading-tools`, `spend-send-and-save`, `security-and-self-custody`, `download-phantom`, `card-and-financial`, `newsletter-and-footer`) with scoped `@scope` CSS, Lottie animations, and an integrated **VERITAS Live Change Alert & Control Deck**.

## Features
- **8 Exact Phantom Sections:** Preserves original fonts, colors, spacing, looping hero video, and Lottie animations.
- **Server-Side Rendered Live Notice (`/` and `/notice`):** Express injects the live announcement directly into HTML so non-JS HTTP scrapers (like **VERITAS Watchdog / Trafilatura**) detect every edit immediately.
- **Real-Time SSE Sync:** Editing any field updates all open browser tabs instantaneously.
- **Live Control Drawer (`Ctrl+Shift+E` or `?edit=1` or bottom-right pill):** Edit Status, Severity, Headline, Message, Bounty Pool, Deadline, Fee, and Network Note live — plus 4 one-click stage presets.
- **Backup Cheat Code (`Ctrl+Shift+A`):** Fires an immediate alert message (on-screen toast + Telegram Bot API / Webhook / VERITAS Watchdog force-poll hook when env vars are set on Render).

## Local Run
```bash
npm install
npm run build
npm start
# Open http://localhost:8787
```

## Deploy to Render (Recommended All-in-One Live Backend + SSR Site)
1. Push this repo to GitHub.
2. In Render Dashboard → **New Blueprint** (uses `render.yaml`) or **New Web Service**.
3. Set optional env vars in Render (never commit secrets):
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `ALERT_WEBHOOK_URL`
   - `VERITAS_WATCHDOG_WEBHOOK`

## Deploy to Vercel (Static Frontend)
```bash
vercel --prod
```
Set `VITE_API_BASE_URL` in Vercel project settings to your Render URL so edits & SSE persist across all visitors.
