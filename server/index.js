import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const STATE_FILE = path.join(__dirname, "state.json");
const PORT = Number(process.env.PORT || 8787);

const PRESETS = {
  nominal: {
    id: "nominal",
    label: "Mainnet Nominal",
    severity: "NOMINAL",
    status: "MAINNET v4.2 OPERATIONAL",
    headline: "Phantom Sovereign AI Bounty Pool Now Live",
    message:
      "Phase IV validator & autonomous security grants are open. All zero-fee cross-chain swaps remain active through the scheduled snapshot window.",
    bountyPool: "$2,500,000",
    deadline: "Dec 30, 2026 · 23:59 UTC",
    fee: "0.00% Zero-Fee Window",
    networkNote: "All 14 global relay nodes healthy · 99.99% finality",
  },
  surge: {
    id: "surge",
    label: "Flash $10M Bounty Surge",
    severity: "WARNING",
    status: "FLASH BOUNTY SURGE ACTIVE",
    headline: "URGENT: Grant Pool Quadrupled to $10,000,000 — Deadline Moved Up",
    message:
      "Governance Proposal #418 passed unanimously. The Sovereign AI security reward pool has surged from $2,500,000 to $10,000,000. Early snapshot closes TONIGHT at 18:00 IST.",
    bountyPool: "$10,000,000",
    deadline: "Dec 23, 2026 · 18:00 IST (URGENT)",
    fee: "0.00% Priority Fast-Track",
    networkNote: "Snapshot accelerated · Immediate verification required",
  },
  critical: {
    id: "critical",
    label: "Critical Security Patch",
    severity: "CRITICAL",
    status: "CRITICAL · ACTION REQUIRED",
    headline: "EMERGENCY ADVISORY: Mandatory Vault Migration v4.3.1",
    message:
      "A high-severity RPC signature mismatch was detected on legacy v4.1 relays. Automated withdrawals are temporarily paused. Upgrade client keys before the emergency freeze window.",
    bountyPool: "$15,000,000 Emergency Pool",
    deadline: "IMMEDIATE · Within 2 Hours",
    fee: "Withdrawals Paused (Safety Lock)",
    networkNote: "VERITAS Integrity Guard triggered · Merkle audit posted",
  },
  fee_hike: {
    id: "fee_hike",
    label: "Protocol Fee Change",
    severity: "WARNING",
    status: "FEE SCHEDULE UPDATED",
    headline: "NOTICE: Emergency Circuit Fee Adjusted to 2.50%",
    message:
      "Due to unprecedented cross-chain bridge volume, the zero-fee promotional window has ended early. Standard bridge settlement fee is now 2.50% until liquidity rebalances.",
    bountyPool: "$2,500,000",
    deadline: "Effective Immediately",
    fee: "2.50% Emergency Circuit Fee",
    networkNote: "Governance quorum reached · Live fee oracle active",
  },
};

function makeInitialState() {
  return {
    ...PRESETS.nominal,
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: "system-seed",
    alertCount: 0,
    lastAlert: null,
  };
}

function loadStore() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
      if (parsed && parsed.state) {
        return {
          state: parsed.state,
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
        };
      }
    }
  } catch (err) {
    console.error("State load fallback:", err.message);
  }
  return { state: makeInitialState(), history: [] };
}

function saveStore(store) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("State persist error:", err.message);
  }
}

function escapeHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function computeDiffs(prev, next) {
  const fields = ["severity", "status", "headline", "message", "bountyPool", "deadline", "fee", "networkNote"];
  const diffs = [];
  for (const key of fields) {
    if (String(prev[key] ?? "") !== String(next[key] ?? "")) {
      diffs.push({
        field: key,
        before: String(prev[key] ?? ""),
        after: String(next[key] ?? ""),
      });
    }
  }
  return diffs;
}

const store = loadStore();
const sseClients = new Set();

function broadcast(eventName, payload) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function dispatchExternalAlerts({ reason, state, diffs = [] }) {
  const deliveries = [];
  const diffLines = diffs.length
    ? diffs.map((d) => `• ${d.field}: ${d.before} → ${d.after}`).join("\n")
    : "• Live protocol broadcast alert triggered";

  const textMsg = [
    `🚨 VERITAS WATCHDOG ALERT [${state.severity}]`,
    `Status: ${state.status}`,
    `Headline: ${state.headline}`,
    `Bounty Pool: ${state.bountyPool}`,
    `Deadline: ${state.deadline}`,
    `Fee: ${state.fee}`,
    `Reason: ${reason}`,
    `Changes (v${state.version}):`,
    diffLines,
  ].join("\n");

  // 1) Telegram Bot API (configured via server env vars — never exposed to browser!)
  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const tgChatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  if (tgToken && tgChatId) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: textMsg,
          disable_web_page_preview: true,
        }),
      });
      deliveries.push({ channel: "telegram", ok: r.ok, status: r.status });
    } catch (err) {
      deliveries.push({ channel: "telegram", ok: false, error: err.message });
    }
  } else {
    deliveries.push({ channel: "telegram", ok: false, skipped: "Set TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID on server" });
  }

  // 2) Generic webhook (Discord / Slack / Make / n8n / custom)
  const webhookUrl = (process.env.ALERT_WEBHOOK_URL || "").trim();
  if (webhookUrl) {
    try {
      const r = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: textMsg,
          event: "veritas_website_change",
          reason,
          state,
          diffs,
          timestamp: new Date().toISOString(),
        }),
      });
      deliveries.push({ channel: "webhook", ok: r.ok, status: r.status });
    } catch (err) {
      deliveries.push({ channel: "webhook", ok: false, error: err.message });
    }
  }

  // 3) Optional direct VERITAS Watchdog force-poll hook
  const veritasHook = (process.env.VERITAS_WATCHDOG_WEBHOOK || "").trim();
  if (veritasHook) {
    try {
      const r = await fetch(veritasHook, { method: "POST" });
      deliveries.push({ channel: "veritas_watchdog", ok: r.ok, status: r.status });
    } catch (err) {
      deliveries.push({ channel: "veritas_watchdog", ok: false, error: err.message });
    }
  }

  const alertRecord = {
    id: `alert_${Date.now()}`,
    reason,
    version: state.version,
    severity: state.severity,
    headline: state.headline,
    diffs,
    deliveries,
    triggeredAt: new Date().toISOString(),
  };

  store.state.alertCount = (store.state.alertCount || 0) + 1;
  store.state.lastAlert = alertRecord;
  saveStore(store);

  broadcast("alert", alertRecord);
  return alertRecord;
}

function buildSsrNoticeMarkup(s) {
  return `
<article id="veritas-ssr-notice" data-version="${escapeHtml(s.version)}" data-severity="${escapeHtml(s.severity)}" style="position:relative;z-index:1;background:#141418;color:#f5f5f7;border-bottom:1px solid rgba(171,159,242,0.22);padding:12px 20px;font-family:system-ui,-apple-system,sans-serif;font-size:13px;">
  <p style="margin:0;font-weight:700;color:#ab9ff2;">[${escapeHtml(s.severity)}] ${escapeHtml(s.status)} — Revision v${escapeHtml(s.version)}</p>
  <h2 style="margin:4px 0;font-size:15px;">${escapeHtml(s.headline)}</h2>
  <p style="margin:4px 0;color:#d4d4dc;">${escapeHtml(s.message)}</p>
  <p style="margin:4px 0;font-size:12px;color:#b8b8c8;">Bounty Pool: <strong>${escapeHtml(s.bountyPool)}</strong> | Deadline: <strong>${escapeHtml(s.deadline)}</strong> | Fee: <strong>${escapeHtml(s.fee)}</strong> | Network: ${escapeHtml(s.networkNote)} | Updated: ${escapeHtml(s.updatedAt)}</p>
</article>`.trim();
}

const app = express();
app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: "1mb" }));

// Health check for Render
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "phantom-veritas-watch",
    version: store.state.version,
    uptimeSec: Math.round(process.uptime()),
  });
});

// Full current live state + presets + channel status (never exposes secrets)
app.get("/api/state", (_req, res) => {
  res.json({
    state: store.state,
    presets: Object.values(PRESETS),
    history: store.history.slice(0, 12),
    channels: {
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      webhookConfigured: Boolean(process.env.ALERT_WEBHOOK_URL),
      veritasHookConfigured: Boolean(process.env.VERITAS_WATCHDOG_WEBHOOK),
    },
  });
});

// Change diff history
app.get("/api/history", (_req, res) => {
  res.json({ history: store.history });
});

// Real-time Server-Sent Events stream for instant browser updates
app.get("/api/events", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  res.write(`event: state\ndata: ${JSON.stringify(store.state)}\n\n`);
  sseClients.add(res);

  const ping = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(ping);
      sseClients.delete(res);
    }
  }, 20000);

  req.on("close", () => {
    clearInterval(ping);
    sseClients.delete(res);
  });
});

// Edit monitored website content live
app.post("/api/state", async (req, res) => {
  const body = req.body || {};
  const preset = body.presetId && PRESETS[body.presetId] ? PRESETS[body.presetId] : null;
  const src = preset ? { ...preset, ...body } : body;

  const allowedSeverities = new Set(["NOMINAL", "WARNING", "CRITICAL"]);
  const next = {
    ...store.state,
    severity: allowedSeverities.has(String(src.severity || "").toUpperCase())
      ? String(src.severity).toUpperCase()
      : store.state.severity,
    status: String(src.status ?? store.state.status).slice(0, 100),
    headline: String(src.headline ?? store.state.headline).slice(0, 200),
    message: String(src.message ?? store.state.message).slice(0, 1000),
    bountyPool: String(src.bountyPool ?? store.state.bountyPool).slice(0, 100),
    deadline: String(src.deadline ?? store.state.deadline).slice(0, 120),
    fee: String(src.fee ?? store.state.fee).slice(0, 100),
    networkNote: String(src.networkNote ?? store.state.networkNote).slice(0, 200),
  };

  const diffs = computeDiffs(store.state, next);
  next.version = (store.state.version || 0) + 1;
  next.updatedAt = new Date().toISOString();
  next.updatedBy = String(body.updatedBy || (preset ? `preset:${preset.id}` : "live-editor")).slice(0, 60);

  store.state = next;
  if (diffs.length > 0) {
    store.history.unshift({
      version: next.version,
      timestamp: next.updatedAt,
      updatedBy: next.updatedBy,
      severity: next.severity,
      headline: next.headline,
      diffs,
    });
    store.history = store.history.slice(0, 40);
  }
  saveStore(store);

  broadcast("state", store.state);
  let alert = null;
  // Only dispatch Phantom's own external alert when explicitly opted in (autoAlert === true).
  // By default, let VERITAS Watchdog detect the /notice diff genuinely and send the alert!
  if (body.autoAlert === true && (diffs.length > 0 || body.forceAlert)) {
    alert = await dispatchExternalAlerts({
      reason: preset ? `Preset applied: ${preset.label}` : "Live content edited",
      state: store.state,
      diffs,
    });
  }

  res.json({ ok: true, state: store.state, diffs, alert, history: store.history.slice(0, 12) });
});

// Discreet Live Trigger: waits 25 seconds by default so the alert arrives naturally
// with full before -> after diff details of what changed.
app.post("/api/alert/trigger", async (req, res) => {
  const customReason = String((req.body && req.body.reason) || "Live status broadcast").slice(0, 140);
  const customMessage = req.body && req.body.message ? String(req.body.message).slice(0, 500) : null;
  const delaySec = Math.max(0, Math.min(120, Number(req.body?.delaySeconds ?? 25)));

  if (customMessage) {
    store.state = {
      ...store.state,
      message: customMessage,
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);
    broadcast("state", store.state);
  }

  const snapshotState = { ...store.state };
  const latestDiffs = store.history[0]?.diffs ? [...store.history[0].diffs] : [];

  if (delaySec > 0) {
    setTimeout(() => {
      void dispatchExternalAlerts({
        reason: customReason,
        state: snapshotState,
        diffs: latestDiffs,
      });
    }, delaySec * 1000);

    res.json({
      ok: true,
      scheduled: true,
      delaySeconds: delaySec,
      alert: {
        id: `queued_${Date.now()}`,
        reason: customReason,
        version: snapshotState.version,
        severity: snapshotState.severity,
        headline: snapshotState.headline,
        diffs: latestDiffs,
        deliveries: [],
        triggeredAt: new Date().toISOString(),
      },
      state: store.state,
    });
    return;
  }

  const alert = await dispatchExternalAlerts({
    reason: customReason,
    state: snapshotState,
    diffs: latestDiffs,
  });
  res.json({ ok: true, scheduled: false, delaySeconds: 0, alert, state: store.state });
});

// Ultra-clean SSR semantic HTML page for VERITAS Watchdog (Trafilatura zero-noise diffing)
app.get("/notice", (_req, res) => {
  const s = store.state;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Phantom Protocol Official Live Notice — v${escapeHtml(s.version)}</title>
  <meta name="description" content="${escapeHtml(s.headline)} | ${escapeHtml(s.bountyPool)} | ${escapeHtml(s.deadline)}" />
</head>
<body style="background:#141418;color:#f5f5f7;font-family:system-ui,sans-serif;max-width:760px;margin:48px auto;padding:0 20px;line-height:1.6;">
  <main>
    <p><strong>Severity:</strong> ${escapeHtml(s.severity)} | <strong>Revision:</strong> v${escapeHtml(s.version)}</p>
    <h1>${escapeHtml(s.headline)}</h1>
    <p><strong>Status:</strong> ${escapeHtml(s.status)}</p>
    <p>${escapeHtml(s.message)}</p>
    <ul>
      <li><strong>Bounty Pool:</strong> ${escapeHtml(s.bountyPool)}</li>
      <li><strong>Snapshot Deadline:</strong> ${escapeHtml(s.deadline)}</li>
      <li><strong>Protocol Fee:</strong> ${escapeHtml(s.fee)}</li>
      <li><strong>Network Health:</strong> ${escapeHtml(s.networkNote)}</li>
      <li><strong>Last Updated:</strong> ${escapeHtml(s.updatedAt)}</li>
    </ul>
  </main>
</body>
</html>`);
});

// Serve built static assets from dist/
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { index: false }));

  // Express 5 wildcard catch-all: SSR-inject live monitored notice into index.html
  // so non-JS HTTP scrapers (VERITAS Watchdog) see every change!
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/") || req.path === "/notice") {
      return next();
    }
    const indexPath = path.join(DIST_DIR, "index.html");
    if (!fs.existsSync(indexPath)) {
      res.status(404).send("Build not found. Run npm run build first.");
      return;
    }
    const rawHtml = fs.readFileSync(indexPath, "utf8");
    const injected = rawHtml.replace(
      '<div id="root"></div>',
      `${buildSsrNoticeMarkup(store.state)}\n    <div id="root"></div>`
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(injected);
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[phantom-veritas-watch] Live SSR + API server listening on http://localhost:${PORT}`);
});
