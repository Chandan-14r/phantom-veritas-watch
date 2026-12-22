import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BellRing,
  Check,
  Copy,
  Edit3,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export function getApiUrl(path) {
  return `${API_BASE}${path}`;
}

export function LiveNoticeBanner({ state, onOpenEditor, lastDiffCount }) {
  const prefersReduced = useReducedMotion();
  if (!state) return null;

  return (
    <section
      className="pv-banner"
      data-severity={state.severity}
      aria-live="polite"
      aria-label="Live VERITAS Monitored Protocol Notice"
    >
      <div className="pv-banner-inner">
        <div className="pv-banner-top">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="pv-pill">
              <span className="pv-dot" />
              {state.status}
            </span>
            <span style={{ fontSize: 11, color: "rgba(226,226,240,0.62)", fontFamily: "ui-monospace, monospace" }}>
              REV v{state.version} · VERITAS WATCHDOG TARGET
            </span>
            {lastDiffCount > 0 && (
              <span
                className="pv-pill"
                style={{
                  borderColor: "rgba(16,185,129,0.5)",
                  background: "rgba(16,185,129,0.16)",
                  color: "#6ee7b7",
                }}
              >
                {lastDiffCount} live field{lastDiffCount > 1 ? "s" : ""} changed
              </span>
            )}
          </div>

          <button type="button" className="pv-action-btn" onClick={onOpenEditor}>
            <Edit3 size={13} />
            Edit Live Notice
          </button>
        </div>

        <motion.div
          key={`${state.version}-${state.severity}`}
          initial={prefersReduced ? false : { opacity: 0.4, transform: "translateY(4px)" }}
          animate={{ opacity: 1, transform: "translateY(0)" }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          style={{ display: "flex", flexDirection: "column", gap: 6 }}
        >
          <h2 className="pv-banner-headline">{state.headline}</h2>
          <p className="pv-banner-msg">{state.message}</p>
        </motion.div>

        <div className="pv-metrics-row">
          <div className="pv-metric">
            <div className="pv-metric-label">Reward / Bounty Pool</div>
            <div className="pv-metric-val">{state.bountyPool}</div>
          </div>
          <div className="pv-metric">
            <div className="pv-metric-label">Snapshot Deadline</div>
            <div className="pv-metric-val">{state.deadline}</div>
          </div>
          <div className="pv-metric">
            <div className="pv-metric-label">Settlement Fee</div>
            <div className="pv-metric-val">{state.fee}</div>
          </div>
          <div className="pv-metric">
            <div className="pv-metric-label">Network Integrity</div>
            <div className="pv-metric-val">{state.networkNote}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LiveAlertToast({ alert, onDismiss }) {
  const prefersReduced = useReducedMotion();
  return (
    <AnimatePresence>
      {alert && (
        <motion.div
          key={alert.id}
          className="pv-toast"
          data-severity={alert.severity}
          role="alert"
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, transform: "translateY(14px) scale(0.97)" }}
          animate={{ opacity: 1, transform: "translateY(0) scale(1)" }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, transform: "translateY(12px) scale(0.97)" }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 11 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: alert.severity === "CRITICAL" ? "rgba(244,63,94,0.2)" : "rgba(171,159,242,0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {alert.severity === "CRITICAL" ? (
                <ShieldAlert size={18} color="#fb7185" />
              ) : (
                <BellRing size={18} color="#ab9ff2" />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#ab9ff2" }}>
                <span>VERITAS CHANGE ALERT · v{alert.version}</span>
                <span style={{ color: "rgba(255,255,255,0.5)" }}>{alert.severity}</span>
              </div>
              <div style={{ marginTop: 3, fontSize: 14, fontWeight: 700 }}>{alert.headline}</div>
              <div style={{ marginTop: 3, fontSize: 12, color: "rgba(235,235,245,0.75)" }}>
                {alert.reason}
                {Array.isArray(alert.deliveries) &&
                  alert.deliveries.some((d) => d.ok) &&
                  " · External alert dispatched!"}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss alert"
              style={{
                border: 0,
                background: "transparent",
                color: "rgba(255,255,255,0.65)",
                cursor: "pointer",
                padding: 4,
              }}
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function LiveControlDrawer({
  open,
  onClose,
  state,
  presets,
  history,
  channels,
  onSave,
  onTriggerCheat,
  busy,
  lastStatusMsg,
}) {
  const [form, setForm] = useState(state || {});
  const [autoAlert, setAutoAlert] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState("");

  useEffect(() => {
    if (open && state) {
      setForm({
        severity: state.severity,
        status: state.status,
        headline: state.headline,
        message: state.message,
        bountyPool: state.bountyPool,
        deadline: state.deadline,
        fee: state.fee,
        networkNote: state.networkNote,
      });
    }
  }, [open, state]);

  if (!open) return null;

  const watchUrl = `${window.location.origin}/notice`;

  const copyText = (label, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedUrl(label);
      window.setTimeout(() => setCopiedUrl(""), 1600);
    }).catch(() => {});
  };

  return (
    <div
      className="pv-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pv-drawer" role="dialog" aria-modal="true" aria-label="Live Protocol Editor">
        <div className="pv-drawer-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700 }}>
              <Activity size={17} color="#ab9ff2" />
              Live Control &amp; Alert Deck
            </div>
            <div style={{ fontSize: 11, color: "rgba(226,226,240,0.58)", marginTop: 2 }}>
              Shortcuts: <code>Ctrl+Shift+E</code> editor · <code>Ctrl+Shift+A</code> cheat-code alert
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close control drawer"
            style={{
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.06)",
              color: "#fff",
              borderRadius: 8,
              width: 30,
              height: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div className="pv-drawer-body">
          {/* One-Click Presets */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(226,226,240,0.65)", marginBottom: 8 }}>
              Instant Stage Presets
            </div>
            <div className="pv-presets">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="pv-preset-btn"
                  disabled={busy}
                  onClick={() => onSave({ presetId: p.id, autoAlert })}
                >
                  <Sparkles size={12} style={{ marginRight: 5, verticalAlign: "-1px", color: "#ab9ff2" }} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cheat Code Instant Alert Trigger */}
          <div
            style={{
              borderRadius: 12,
              border: "1px solid rgba(244,63,94,0.34)",
              background: "rgba(244,63,94,0.08)",
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#fda4af" }}>
              Demo Cheat Code — Backup Alert Trigger
            </div>
            <div style={{ fontSize: 11.5, color: "rgba(255,228,230,0.8)", lineHeight: 1.45 }}>
              If anything lags during the viva, press this button (or <code>Ctrl+Shift+A</code>) to immediately push the alert message.
            </div>
            <button
              type="button"
              className="pv-btn-cheat"
              disabled={busy}
              onClick={() => onTriggerCheat("Cheat Code Instant Trigger (Viva Backup)")}
            >
              <Zap size={15} />
              {busy ? "Dispatching..." : "Fire Instant Alert Message"}
            </button>
            <div style={{ fontSize: 10.5, color: "rgba(226,226,240,0.6)", display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span>Telegram: {channels?.telegramConfigured ? "Connected" : "Env not set"}</span>
              <span>Webhook: {channels?.webhookConfigured ? "Connected" : "Env not set"}</span>
              <span>VERITAS Hook: {channels?.veritasHookConfigured ? "Connected" : "Optional"}</span>
            </div>
          </div>

          {lastStatusMsg && (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid rgba(16,185,129,0.45)",
                background: "rgba(16,185,129,0.12)",
                color: "#a7f3d0",
                padding: "8px 11px",
                fontSize: 12,
              }}
            >
              {lastStatusMsg}
            </div>
          )}

          {/* Watchdog Target URL */}
          <div
            style={{
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.03)",
              padding: "9px 11px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(226,226,240,0.56)" }}>
                Clean VERITAS Watchdog URL
              </div>
              <div style={{ fontSize: 12, fontFamily: "ui-monospace, monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {watchUrl}
              </div>
            </div>
            <button
              type="button"
              className="pv-action-btn"
              onClick={() => copyText("watch", watchUrl)}
            >
              {copiedUrl === "watch" ? <Check size={12} /> : <Copy size={12} />}
              {copiedUrl === "watch" ? "Copied" : "Copy"}
            </button>
          </div>

          {/* Full Custom Live Editor */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSave({ ...form, autoAlert });
            }}
            style={{ display: "flex", flexDirection: "column", gap: 11 }}
          >
            <div className="pv-field">
              <label>Severity</label>
              <select
                className="pv-select"
                value={form.severity || "NOMINAL"}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                <option value="NOMINAL">NOMINAL (Green)</option>
                <option value="WARNING">WARNING (Amber)</option>
                <option value="CRITICAL">CRITICAL (Red Alert)</option>
              </select>
            </div>
            <div className="pv-field">
              <label>Status Pill</label>
              <input
                className="pv-input"
                value={form.status || ""}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              />
            </div>
            <div className="pv-field">
              <label>Headline</label>
              <input
                className="pv-input"
                value={form.headline || ""}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
              />
            </div>
            <div className="pv-field">
              <label>Announcement Body</label>
              <textarea
                className="pv-textarea"
                value={form.message || ""}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div className="pv-field">
                <label>Bounty Pool</label>
                <input
                  className="pv-input"
                  value={form.bountyPool || ""}
                  onChange={(e) => setForm({ ...form, bountyPool: e.target.value })}
                />
              </div>
              <div className="pv-field">
                <label>Deadline</label>
                <input
                  className="pv-input"
                  value={form.deadline || ""}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
              </div>
            </div>
            <div className="pv-field">
              <label>Settlement Fee</label>
              <input
                className="pv-input"
                value={form.fee || ""}
                onChange={(e) => setForm({ ...form, fee: e.target.value })}
              />
            </div>
            <div className="pv-field">
              <label>Network Health Note</label>
              <input
                className="pv-input"
                value={form.networkNote || ""}
                onChange={(e) => setForm({ ...form, networkNote: e.target.value })}
              />
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "rgba(235,235,245,0.86)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={autoAlert}
                onChange={(e) => setAutoAlert(e.target.checked)}
                style={{ accentColor: "#ab9ff2" }}
              />
              Auto-fire alert notification immediately on publish
            </label>
            <button type="submit" className="pv-btn-primary" disabled={busy}>
              {busy ? "Publishing..." : "Publish Live Change"}
            </button>
          </form>

          {/* Diff Audit History */}
          {history && history.length > 0 && (
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.09)", paddingTop: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(226,226,240,0.6)", marginBottom: 8 }}>
                Recent Live Diffs ({history.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {history.slice(0, 5).map((item) => (
                  <div
                    key={`${item.version}-${item.timestamp}`}
                    style={{
                      borderRadius: 9,
                      border: "1px solid rgba(255,255,255,0.08)",
                      background: "rgba(255,255,255,0.025)",
                      padding: "8px 10px",
                      fontSize: 11.5,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", color: "#ab9ff2", fontWeight: 600 }}>
                      <span>v{item.version} · {item.severity}</span>
                      <span style={{ color: "rgba(255,255,255,0.45)" }}>{item.updatedBy}</span>
                    </div>
                    <div style={{ marginTop: 2, color: "rgba(245,245,250,0.88)" }}>{item.headline}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
