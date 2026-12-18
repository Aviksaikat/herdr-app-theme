import { exec, home, readTextFile, window } from "herdr";

const STORAGE_KEY = "glass-status.agent-limits.v1";

export function loadCachedLimits() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.providers)) return parsed;
  } catch {}
  return { ts: 0, mode: "remaining", providers: [] };
}

export function saveCachedLimits(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function formatReset(resetMs) {
  if (!Number.isFinite(resetMs)) return "";
  const diffSec = Math.max(0, Math.floor((resetMs - Date.now()) / 1000));
  if (diffSec < 60) return "now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h`;
}

function clampPct(n) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function parseIsoMs(s) {
  if (!s) return null;
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : null;
}

function buildEntry({ id, label, icon, plan, windows }) {
  const valid = windows.filter((w) => Number.isFinite(w.remaining));
  if (valid.length === 0) return null;
  const bottleneck = valid.reduce((a, b) => (a.remaining <= b.remaining ? a : b));
  return {
    id,
    label,
    icon,
    plan: plan ?? null,
    remaining: bottleneck.remaining,
    used: bottleneck.used,
    primaryWindow: bottleneck.label,
    resetMs: bottleneck.resetMs ?? null,
    windows: valid,
  };
}

async function fetchAntigravity() {
  for (const bin of [`${home()}/.local/bin/agy`, "agy"]) {
    try {
      const res = await exec(bin, ["usage", "--json"], { timeout: 12000 });
      if (res.code !== 0 || !res.stdout) continue;
      const data = JSON.parse(res.stdout);
      const groups = data?.command?.data?.groups ?? [];
      const buckets = groups.flatMap((g) => g?.buckets ?? []);
      const windows = [];
      for (const b of buckets) {
        if (typeof b?.remaining_fraction !== "number") continue;
        const rem = clampPct(b.remaining_fraction * 100);
        windows.push({
          label: b.window === "5h" ? "5h" : "7d",
          remaining: rem,
          used: 100 - rem,
          resetMs: parseIsoMs(b.reset_time),
        });
      }
      const built = buildEntry({
        id: "antigravity",
        label: "Agy",
        icon: "icons/antigravity.svg",
        windows,
      });
      if (built) return built;
    } catch {}
  }
  return null;
}

async function readClaudeToken() {
  if (window()?.platform === "macos") {
    try {
      const r = await exec("/usr/bin/security", ["find-generic-password", "-s", "Claude Code-credentials", "-w"], { timeout: 3000 });
      if (r.code === 0 && r.stdout.trim()) {
        const d = JSON.parse(r.stdout.trim());
        const tok = d?.claudeAiOauth?.accessToken ?? d?.accessToken;
        if (tok) return tok;
      }
    } catch {}
  }
  try {
    const raw = await readTextFile(`${home()}/.claude/.credentials.json`);
    if (raw) {
      const d = JSON.parse(raw);
      return d?.claudeAiOauth?.accessToken ?? d?.accessToken ?? null;
    }
  } catch {}
  return null;
}

async function fetchClaude() {
  try {
    const tok = await readClaudeToken();
    if (!tok) return null;
    const resp = await fetch("https://api.anthropic.com/api/oauth/usage", {
      headers: {
        Authorization: `Bearer ${tok}`,
        "anthropic-beta": "oauth-2025-04-20",
        "User-Agent": "claude-code/2.0",
      },
    });
    if (!resp.ok) return null;
    const d = await resp.json();
    const windows = [];
    if (typeof d?.five_hour?.utilization === "number") {
      const used = clampPct(d.five_hour.utilization);
      windows.push({ label: "5h", used, remaining: 100 - used, resetMs: parseIsoMs(d.five_hour.resets_at) });
    }
    if (typeof d?.seven_day?.utilization === "number") {
      const used = clampPct(d.seven_day.utilization);
      windows.push({ label: "7d", used, remaining: 100 - used, resetMs: parseIsoMs(d.seven_day.resets_at) });
    }
    return buildEntry({
      id: "claude",
      label: "Claude",
      icon: "icons/claude.svg",
      windows,
    });
  } catch {
    return null;
  }
}

async function fetchCodex() {
  try {
    const raw = await readTextFile(`${home()}/.codex/auth.json`);
    if (!raw) return null;
    const auth = JSON.parse(raw);
    const tok = auth?.tokens?.access_token;
    if (!tok) return null;
    const headers = { Authorization: `Bearer ${tok}`, "User-Agent": "codex-cli" };
    if (auth?.tokens?.account_id) headers["ChatGPT-Account-Id"] = auth.tokens.account_id;
    const resp = await fetch("https://chatgpt.com/backend-api/wham/usage", { headers });
    if (!resp.ok) return null;
    const d = await resp.json();
    const rawWins = [d?.rate_limit?.secondary_window, d?.rate_limit?.primary_window].filter(Boolean);
    const windows = [];
    for (const w of rawWins) {
      if (typeof w?.used_percent !== "number") continue;
      const used = clampPct(w.used_percent);
      const secs = w.limit_window_seconds ?? 604800;
      const resetMs = typeof w.reset_at === "number"
        ? w.reset_at * 1000
        : typeof w.reset_after_seconds === "number"
          ? Date.now() + w.reset_after_seconds * 1000
          : null;
      windows.push({
        label: secs <= 21600 ? "5h" : "7d",
        used,
        remaining: 100 - used,
        resetMs,
      });
    }
    return buildEntry({
      id: "codex",
      label: "Codex",
      icon: "icons/codex.svg",
      plan: d?.plan_type ?? null,
      windows,
    });
  } catch {
    return null;
  }
}

/** Fetch live usage quotas across Antigravity, Claude Code, and Codex in parallel without dropping cached peers mid-flight. */
export async function fetchAllLimits(onUpdate, seedProviders = []) {
  const ORDER = ["antigravity", "claude", "codex"];
  const byId = Object.fromEntries((seedProviders ?? []).filter(Boolean).map((p) => [p.id, p]));
  const emit = () => {
    if (!onUpdate) return;
    const list = ORDER.map((id) => byId[id]).filter(Boolean);
    if (list.length > 0) onUpdate(list);
  };
  const fresh = await Promise.all([
    fetchAntigravity().then((r) => { if (r) { byId[r.id] = r; emit(); } return r; }),
    fetchClaude().then((r) => { if (r) { byId[r.id] = r; emit(); } return r; }),
    fetchCodex().then((r) => { if (r) { byId[r.id] = r; emit(); } return r; }),
  ]);
  const live = ORDER.map((id) => fresh.find((p) => p?.id === id) ?? byId[id]).filter(Boolean);
  return live;
}
