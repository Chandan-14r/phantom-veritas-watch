import { useCallback, useEffect, useState } from "react";
import { Activity } from "lucide-react";

import HeaderNavigation from "./sections/header-navigation/App.jsx";
import "./sections/header-navigation/style.css";
import TradingHero from "./sections/trading-hero/App.jsx";
import "./sections/trading-hero/style.css";
import TradingTools from "./sections/trading-tools/App.jsx";
import "./sections/trading-tools/style.css";
import SpendSendAndSave from "./sections/spend-send-and-save/App.jsx";
import "./sections/spend-send-and-save/style.css";
import SecurityAndSelfCustody from "./sections/security-and-self-custody/App.jsx";
import "./sections/security-and-self-custody/style.css";
import DownloadPhantom from "./sections/download-phantom/App.jsx";
import "./sections/download-phantom/style.css";
import CardAndFinancial from "./sections/card-and-financial/App.jsx";
import "./sections/card-and-financial/style.css";
import NewsletterAndFooter from "./sections/newsletter-and-footer/App.jsx";
import "./sections/newsletter-and-footer/style.css";

import {
  LiveAlertToast,
  LiveControlDrawer,
  LiveNoticeBanner,
  getApiUrl,
} from "./components/LiveProtocolHUD.jsx";

const FALLBACK_STATE = {
  version: 1,
  severity: "NOMINAL",
  status: "MAINNET v4.2 OPERATIONAL",
  headline: "Phantom Sovereign AI Bounty Pool Now Live",
  message:
    "Phase IV validator & autonomous security grants are open. All zero-fee cross-chain swaps remain active through the scheduled snapshot window.",
  bountyPool: "$2,500,000",
  deadline: "Dec 30, 2026 · 23:59 UTC",
  fee: "0.00% Zero-Fee Window",
  networkNote: "All 14 global relay nodes healthy · 99.99% finality",
};

const FALLBACK_PRESETS = [
  { id: "nominal", label: "Mainnet Nominal" },
  { id: "surge", label: "Flash $10M Bounty Surge" },
  { id: "critical", label: "Critical Security Patch" },
  { id: "fee_hike", label: "Protocol Fee Change" },
];

export default function App() {
  const [liveState, setLiveState] = useState(FALLBACK_STATE);
  const [presets, setPresets] = useState(FALLBACK_PRESETS);
  const [history, setHistory] = useState([]);
  const [channels, setChannels] = useState({});
  const [drawerOpen, setDrawerOpen] = useState(
    () => new URLSearchParams(window.location.search).get("edit") === "1"
  );
  const [toast, setToast] = useState(null);
  const [lastDiffCount, setLastDiffCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lastStatusMsg, setLastStatusMsg] = useState("");

  useEffect(() => {
    document.body.classList.add("pv-hydrated");
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch(getApiUrl("/api/state"), { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.state) setLiveState(data.state);
      if (Array.isArray(data.presets)) setPresets(data.presets);
      if (Array.isArray(data.history)) setHistory(data.history);
      if (data.channels) setChannels(data.channels);
    } catch {
      // Static preview fallback when API server isn't attached
    }
  }, []);

  useEffect(() => {
    void refreshState();
    let es;
    try {
      es = new EventSource(getApiUrl("/api/events"));
      es.addEventListener("state", (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          setLiveState(parsed);
        } catch {}
      });
      es.addEventListener("alert", (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          setToast(parsed);
          setLastDiffCount(Array.isArray(parsed.diffs) ? parsed.diffs.length : 0);
          window.setTimeout(() => {
            setToast((cur) => (cur?.id === parsed.id ? null : cur));
          }, 6500);
        } catch {}
      });
    } catch {}
    return () => {
      if (es) es.close();
    };
  }, [refreshState]);

  const handleSave = useCallback(async (payload) => {
    setBusy(true);
    setLastStatusMsg("");
    try {
      const res = await fetch(getApiUrl("/api/state"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.state) setLiveState(data.state);
      if (Array.isArray(data.history)) setHistory(data.history);
      setLastDiffCount(Array.isArray(data.diffs) ? data.diffs.length : 0);
      setLastStatusMsg(
        `Published v${data.state?.version} (${data.diffs?.length || 0} fields changed)${
          data.alert ? " · Alert dispatched!" : ""
        }`
      );
      if (data.alert) {
        setToast(data.alert);
        window.setTimeout(() => {
          setToast((cur) => (cur?.id === data.alert.id ? null : cur));
        }, 6500);
      }
    } catch {
      // Pure static Vercel fallback without backend
      setLastStatusMsg("Backend unreachable — check Render server URL or run npm run server locally.");
    } finally {
      setBusy(false);
    }
  }, []);

  const handleTriggerCheat = useCallback(async (reason) => {
    setBusy(true);
    setLastStatusMsg("");
    try {
      const res = await fetch(getApiUrl("/api/alert/trigger"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.alert) {
        setToast(data.alert);
        const okCount = (data.alert.deliveries || []).filter((d) => d.ok).length;
        setLastStatusMsg(
          okCount > 0
            ? `Cheat-code alert sent to ${okCount} external channel(s)!`
            : "On-screen alert fired! (Set TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID on Render for phone delivery.)"
        );
        window.setTimeout(() => {
          setToast((cur) => (cur?.id === data.alert.id ? null : cur));
        }, 6500);
      }
    } catch {
      const localAlert = {
        id: `local_${Date.now()}`,
        severity: liveState.severity,
        version: liveState.version,
        headline: liveState.headline,
        reason: `${reason} (local fallback)`,
        deliveries: [],
      };
      setToast(localAlert);
      setLastStatusMsg("On-screen cheat-code alert fired (local fallback mode).");
      window.setTimeout(() => {
        setToast((cur) => (cur?.id === localAlert.id ? null : cur));
      }, 6500);
    } finally {
      setBusy(false);
    }
  }, [liveState]);

  // Global keyboard shortcuts: Ctrl+Shift+E (editor), Ctrl+Shift+A (cheat-code alert)
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        setDrawerOpen((v) => !v);
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        void handleTriggerCheat("Keyboard Cheat Code (Ctrl+Shift+A)");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleTriggerCheat]);

  return (
    <div className="section-stack">
      <div className="header-navigation-root">
        <HeaderNavigation />
      </div>

      {/* Live VERITAS-Monitored Protocol Notice Banner */}
      <LiveNoticeBanner
        state={liveState}
        onOpenEditor={() => setDrawerOpen(true)}
        lastDiffCount={lastDiffCount}
      />

      <div className="trading-hero-root">
        <TradingHero />
      </div>
      <div className="trading-tools-root">
        <TradingTools />
      </div>
      <div className="spend-send-and-save-root">
        <SpendSendAndSave />
      </div>
      <div className="security-and-self-custody-root">
        <SecurityAndSelfCustody />
      </div>
      <div className="download-phantom-root">
        <DownloadPhantom />
      </div>
      <div className="card-and-financial-root">
        <CardAndFinancial />
      </div>
      <div className="newsletter-and-footer-root">
        <NewsletterAndFooter />
      </div>

      <button
        type="button"
        className="pv-fab"
        onClick={() => setDrawerOpen(true)}
        title="Open Live Protocol Editor & Cheat-Code Alert Deck (Ctrl+Shift+E)"
      >
        <Activity size={15} color="#ab9ff2" />
        <span>Live Control</span>
      </button>

      <LiveAlertToast alert={toast} onDismiss={() => setToast(null)} />

      <LiveControlDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        state={liveState}
        presets={presets}
        history={history}
        channels={channels}
        onSave={handleSave}
        onTriggerCheat={handleTriggerCheat}
        busy={busy}
        lastStatusMsg={lastStatusMsg}
      />
    </div>
  );
}
