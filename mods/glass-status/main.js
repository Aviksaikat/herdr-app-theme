import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  spaces, agents, theme, settings, layoutOptions, shared, setShared, props, openOverlay, closeOverlay,
  run, window, keys, appHome, readTextFile, writeTextFile, checking,
} from "herdr";
import {
  loadCachedLimits, saveCachedLimits, formatReset, fetchAllLimits,
} from "./limits.js";

const SHIPPED = ["main", "terminals", "win98"];
const CARDS = ["top", "sidebar", "tabs", "panel", "status"];
const PASTEL_STRIPS = ["#7a7aa0", "#5599ff", "#e05a4f", "#ff9966", "#ff9900"];

const THEME_LABELS = {
  "tokyo-cyan": "Tokyo Cyan",
  "gruvbox-amber": "Gruvbox Amber",
  "aurora-emerald": "Aurora Emerald",
  "catppuccin-mocha": "Cpn Mocha",
  "catppuccin-frappe": "Cpn Frappé",
  "catppuccin-macchiato": "Cpn Macchiato",
  "catppuccin-sapphire": "Cpn Sapphire",
  "catppuccin-dracula": "Cpn × Dracula",
  "dracula-material": "Dracula × Mat",
  "tokyo-catppuccin": "Tokyo × Cpn",
  dracula: "Dracula",
  "material-dark": "Material",
};

const FROSTS = {
  ultra: { card: "4d", pane: "70", border: "59", paneBorder: "47", focus: "cc" },
  clear: { card: "6b", pane: "99", border: "61", paneBorder: "4d", focus: "db" },
  balanced: { card: "8a", pane: "b8", border: "66", paneBorder: "52", focus: "e3" },
  deep: { card: "a8", pane: "d4", border: "6b", paneBorder: "59", focus: "eb" },
};

const BUILTIN_RGB = {
  graphite: { card: "#181a1f", pane: "#1f2228", accent: "#a7b4c6" },
  ink: { card: "#0e1015", pane: "#14171f", accent: "#8ab4f8" },
  moss: { card: "#111a16", pane: "#16211c", accent: "#84c9a2" },
  paper: { card: "#f2f2f5", pane: "#fafafa", accent: "#0969da" },
};

function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  return hex.slice(0, 7) + aa;
}

function indexNodes(root) {
  const out = {};
  const walk = (n) => {
    if (n?.id) out[n.id] = n;
    (n?.children ?? []).forEach(walk);
  };
  walk(root);
  return out;
}

async function resolveThemeColors(themeKey, liveTheme) {
  if (typeof themeKey === "string" && themeKey && !themeKey.includes("/") && !themeKey.includes("..")) {
    try {
      const raw = await readTextFile(`${appHome()}/themes/${themeKey}.json`);
      if (raw) {
        const t = JSON.parse(raw);
        const bg = (t.colors?.background ?? t.background)?.slice(0, 7);
        if (typeof bg === "string" && /^#[0-9a-f]{6}$/i.test(bg)) {
          const accent = (t.colors?.accent ?? liveTheme?.accent ?? "#a7b4c6").slice(0, 7);
          return {
            cardRgb: (t.colors?.chrome ?? bg).slice(0, 7),
            paneRgb: bg,
            borderRgb: accent,
            paneBorderRgb: (t.colors?.border ?? accent).slice(0, 7),
            focusRgb: accent,
            canvasRgb: (t.colors?.canvas ?? bg).slice(0, 7),
          };
        }
      }
    } catch {}
  }
  const b = BUILTIN_RGB[themeKey] ?? BUILTIN_RGB.graphite;
  const accent = typeof liveTheme?.accent === "string" && /^#[0-9a-f]{6}/i.test(liveTheme.accent)
    ? liveTheme.accent.slice(0, 7)
    : b.accent;
  return { cardRgb: b.card, paneRgb: b.pane, borderRgb: accent, paneBorderRgb: accent, focusRgb: accent, canvasRgb: b.card };
}

async function syncThemeToLayout({ layoutName, themeKey, themeColors, frostId }) {
  if (checking() || !layoutName || SHIPPED.includes(layoutName)) return;
  const file = `${appHome()}/layouts/${layoutName}.json`;
  const raw = await readTextFile(file);
  if (!raw) return;

  const d = JSON.parse(raw);
  const p = await resolveThemeColors(themeKey, themeColors);
  const f = FROSTS[frostId] ?? FROSTS.clear;

  const cardBg = p.cardRgb + f.card;
  const cardBorder = p.borderRgb + f.border;
  const paneBg = p.paneRgb + f.pane;
  const paneBorder = p.paneBorderRgb + f.paneBorder;
  const focusBorder = p.focusRgb + f.focus;

  let changed = false;
  if (d.window_blur === false) {
    const nextBg = { gradient: [p.paneRgb, p.canvasRgb], angle: 155 };
    if (JSON.stringify(d.background) !== JSON.stringify(nextBg)) {
      d.background = nextBg;
      changed = true;
    }
  }

  const byId = indexNodes(d);
  for (const id of CARDS) {
    const node = byId[id];
    if (!node) continue;
    if (node.background !== cardBg) {
      node.background = cardBg;
      changed = true;
    }
    if (node.border && node.border.color !== cardBorder) {
      node.border.color = cardBorder;
      changed = true;
    }
  }
  const pane = byId.main?.content?.pane;
  if (pane) {
    if (pane.background !== paneBg) {
      pane.background = paneBg;
      changed = true;
    }
    if (pane.border && pane.border.color !== paneBorder) {
      pane.border.color = paneBorder;
      changed = true;
    }
    if (pane.focus && pane.focus.color !== focusBorder) {
      pane.focus.color = focusBorder;
      changed = true;
    }
  }

  if (changed) await writeTextFile(file, JSON.stringify(d, null, 2) + "\n", raw);
}

function formatShortcut(shortcut, mac) {
  const labels = mac
    ? { control: "⌃", alt: "⌥", shift: "⇧", platform: "⌘", function: "Fn" }
    : { control: "Ctrl", alt: "Alt", shift: "⇧", platform: "Super", function: "Fn" };
  const modifier = new Map([
    ["ctrl", "control"], ["alt", "alt"], ["shift", "shift"], ["fn", "function"],
    ["cmd", "platform"], ["super", "platform"], ["win", "platform"],
    ["secondary", mac ? "platform" : "control"],
  ]);
  const keyLabels = new Map([...Object.entries(labels), ["escape", "Esc"], ["pageup", "Page Up"], ["pagedown", "Page Down"]]);
  const lowerAscii = (text) => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase());

  return (shortcut ?? "").split(/\p{White_Space}+/u).filter(Boolean).map((stroke) => {
    const parts = stroke.split("-");
    const held = new Set();
    let key;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const lower = lowerAscii(part);
      const mod = modifier.get(lower);
      if (mod) held.add(mod);
      else if (i === parts.length - 1) {
        if (/^[A-Z]$/.test(part)) held.add("shift");
        key = lower;
      } else if (parts[i + 1] === "" && stroke.endsWith("-")) {
        key = "-";
        break;
      } else if (parts[i + 1].length > 1 && parts[i + 1].startsWith(">")) {
        key = part;
        i++;
      } else return stroke;
    }
    if (key === undefined) {
      key = ["shift", "control", "alt", "platform", "function"].find((mod) => held.has(mod));
      if (key === undefined) return stroke;
      held.delete(key);
    }
    const first = [...key][0] ?? "";
    const label = keyLabels.get(key) ?? first.toUpperCase() + key.slice(first.length);
    return [...Object.keys(labels).filter((mod) => held.has(mod)).map((mod) => labels[mod]), label].join(mac ? "" : " ");
  }).join(", ");
}

function barColorFor(t, remaining) {
  if (remaining <= 15) return "#ff5555";
  if (remaining <= 35) return "#fbbf24";
  return t.done ?? "#50fa7b";
}

function limitTooltip(p) {
  const name = p.id === "antigravity" ? "Antigravity" : p.label;
  const parts = p.windows.map((w) => {
    const rst = formatReset(w.resetMs);
    return `${w.label}: ${w.remaining}% left (${w.used}% used${rst ? `, resets ${rst}` : ""})`;
  });
  return `${name}${p.plan ? ` (${p.plan})` : ""} · ${parts.join(" · ")} · Click for details`;
}

const SHARED_KEY = "glass.limits.data";

export default class GlassStatus extends View {
  init(_props, cx) {
    const options = props();
    this.isPopup = options?.view === "limits" || Boolean(options?.overlay);
    this.lastSyncKey = null;
    this.pendingSync = null;
    this.syncing = false;
    this.refreshing = false;
    this.limits = this.readState();
    if (this.isPopup) {
      this.handle = cx.focus_handle();
      this.handle.focus();
    }
    if (checking()) return;
    if (!this.isPopup) {
      setShared(SHARED_KEY, this.limits);
      cx.timer.every(120000, (cx) => {
        if (window()?.visible !== false) this.refreshLimits(cx);
      });
      this.refreshLimits(cx);
    } else if (Date.now() - (this.limits.ts ?? 0) > 45000 || (this.limits.providers?.length ?? 0) === 0) {
      this.refreshLimits(cx);
    }
  }

  readState() {
    const s = shared(SHARED_KEY);
    if (s && typeof s === "object" && Array.isArray(s.providers)) return s;
    return loadCachedLimits();
  }

  writeState(next) {
    this.limits = next;
    saveCachedLimits(next);
    setShared(SHARED_KEY, next);
  }

  refreshLimits(cx) {
    if (checking() || this.refreshing) return;
    this.refreshing = true;
    cx.spawn(async (cx) => {
      try {
        const seed = this.readState().providers ?? [];
        const apply = (providers) => {
          const prev = this.readState();
          if (providers.length > 0 || prev.providers.length === 0) {
            this.writeState({ ts: Date.now(), mode: prev.mode ?? "remaining", providers });
            cx.notify();
          }
        };
        const providers = await fetchAllLimits((partial) => apply(partial), seed);
        apply(providers);
      } catch {}
      this.refreshing = false;
      cx.notify();
    });
  }

  setMode(mode, cx) {
    const cur = this.readState();
    this.writeState({ ...cur, mode });
    cx.notify();
  }

  renderLimitsPopup(t) {
    const mode = this.limits.mode === "used" ? "used" : "remaining";
    const providers = this.limits.providers ?? [];
    const pillBtn = (id, label, active, onClick) => div()
      .id(id)
      .px(8)
      .py(3)
      .rounded(6)
      .cursor_pointer()
      .text_size(11)
      .bg(active ? t.selected : t.raised)
      .text_color(active ? t.foreground : t.muted)
      .when(active, (el) => el.font_medium())
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click(onClick)
      .child(label);

    return v_flex()
      .id("limits-popup")
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape") {
          closeOverlay(props().overlay);
          cx.stop_propagation();
        }
      })
      .w_full()
      .p(14)
      .gap(10)
      .bg(t.popover)
      .text_color(t.foreground)
      .child(
        h_flex()
          .items_center()
          .justify_between()
          .child(div().text_size(13).font_semibold().child("Agent Usage Limits"))
          .child(
            h_flex()
              .gap(4)
              .items_center()
              .child(pillBtn("mode-rem", "Left", mode === "remaining", (_e, cx) => this.setMode("remaining", cx)))
              .child(pillBtn("mode-used", "Used", mode === "used", (_e, cx) => this.setMode("used", cx)))
              .child(pillBtn("limits-refresh", this.refreshing ? "..." : "↻", false, (_e, cx) => this.refreshLimits(cx))),
          ),
      )
      .when(providers.length === 0, (el) => el.child(
        div().py(16).text_size(12).text_color(t.dim).child(this.refreshing ? "Fetching agent quotas..." : "No active agent quota data found."),
      ))
      .child(
        v_flex()
          .w_full()
          .gap(8)
          .children(providers.map((p) => {
            const title = p.id === "antigravity" ? "Antigravity" : p.id === "claude" ? "Claude Code" : "Codex";
            return v_flex()
              .p(9)
              .gap(6)
              .rounded(8)
              .bg(t.raised)
              .border(1)
              .border_color(t.border)
              .child(
                h_flex()
                  .items_center()
                  .justify_between()
                  .child(
                    h_flex()
                      .gap(6)
                      .items_center()
                      .child(image(p.icon).size(13))
                      .child(div().text_size(12).font_semibold().child(title)),
                  )
                  .when(Boolean(p.plan), (el) => el.child(
                    div().text_size(10.5).text_color(t.dim).child(p.plan),
                  )),
              )
              .children(p.windows.map((w) => {
                const val = mode === "used" ? w.used : w.remaining;
                const fillPct = mode === "used" ? w.used : w.remaining;
                const color = barColorFor(t, w.remaining);
                const rst = formatReset(w.resetMs);
                return v_flex()
                  .gap(3)
                  .child(
                    h_flex()
                      .items_center()
                      .justify_between()
                      .text_size(11)
                      .child(div().text_color(t.muted).child(`${w.label} (${mode === "used" ? "used" : "left"})`))
                      .child(
                        h_flex()
                          .gap(6)
                          .items_center()
                          .when(Boolean(rst), (el) => el.child(div().text_color(t.dim).child(`resets ${rst}`)))
                          .child(div().font_semibold().text_color(color).child(`${val}%`)),
                      ),
                  )
                  .child(
                    div()
                      .w(270)
                      .h(5)
                      .rounded(3)
                      .bg("#ffffff1c")
                      .child(div().w(Math.max(4, Math.round((270 * fillPct) / 100))).h_full().rounded(3).bg(color)),
                  );
              }));
          })),
      );
  }

  hint() {
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const key = formatShortcut(b?.keys, window()?.platform === "macos");
    return key ? `${key}  commands` : "commands";
  }

  /** Sync frosted card/pane tints whenever the active theme or clarity option changes. */
  scheduleThemeSync(cx, opts, themeKey, t) {
    if (checking()) return;
    const layoutName = shared("layout");
    const frostId = opts.glass_frost;
    if (!layoutName || typeof frostId !== "string") return;
    const syncKey = `${layoutName}|${themeKey ?? ""}|${frostId}|${t.accent ?? ""}`;
    if (syncKey === this.lastSyncKey) return;
    this.pendingSync = { layoutName, themeKey, themeColors: t, frostId, syncKey };
    if (this.syncing) return;

    this.syncing = true;
    cx.spawn(async (cx) => {
      try {
        while (this.pendingSync) {
          const next = this.pendingSync;
          this.pendingSync = null;
          if (next.syncKey === this.lastSyncKey) continue;
          try {
            await syncThemeToLayout(next);
            this.lastSyncKey = next.syncKey;
          } catch {}
        }
      } finally {
        this.syncing = false;
      }
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    this.limits = this.readState();
    if (this.isPopup) return this.renderLimitsPopup(t);
    if (!checking() && window()?.visible !== false && Date.now() - (this.limits.ts ?? 0) > 120000 && !this.refreshing) {
      this.refreshLimits(cx);
    }

    const space = spaces().find((s) => s.active);
    const list = agents();
    const needs = list.filter((a) => a.status === "blocked").length;
    const working = list.filter((a) => a.status === "working").length;
    const opts = layoutOptions();
    const themeKey = settings().theme;
    const themeLabel = THEME_LABELS[themeKey] ?? (typeof themeKey === "string" ? themeKey : "Glass");
    this.scheduleThemeSync(cx, opts, themeKey, t);

    const info = (icon, text) => h_flex()
      .gap(6)
      .items_center()
      .child(svg(`mods/workspace-chrome/${icon}.svg`).size(13))
      .child(text);

    const pill = (id, iconPath, text, active, tip, onClick) => h_flex()
      .id(id)
      .h(20)
      .px(7)
      .gap(5)
      .items_center()
      .rounded(6)
      .cursor_pointer()
      .border(1)
      .border_color(active ? withAlpha(t.accent, "66") : "#00000000")
      .bg(active ? withAlpha(t.accent, "24") : t.raised)
      .text_size(11.2)
      .text_color(active ? t.accent : t.muted)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(tip)
      .on_click(onClick)
      .child(svg(iconPath).size(12))
      .child(text);

    const mode = this.limits.mode === "used" ? "used" : "remaining";
    const providers = this.limits.providers ?? [];
    const limitPill = (p) => {
      const displayPct = mode === "used" ? p.used : p.remaining;
      const barColor = barColorFor(t, p.remaining);
      const fillPx = Math.max(2, Math.round((20 * displayPct) / 100));
      return h_flex()
        .id(`limit-${p.id}`)
        .h(20)
        .px(6)
        .gap(5)
        .items_center()
        .rounded(6)
        .cursor_pointer()
        .bg(t.raised)
        .hover((s) => s.bg(t.hover))
        .tooltip(limitTooltip(p))
        .on_click(() => openOverlay({
          mod: "glass-status",
          kind: "popup",
          width: 320,
          height: 318,
          props: { view: "limits" },
        }))
        .child(image(p.icon).size(12))
        .child(div().text_size(11).text_color(t.muted).child(p.label))
        .child(
          div()
            .w(20)
            .h(4)
            .rounded(2)
            .bg("#ffffff24")
            .child(div().w(fillPx).h_full().rounded(2).bg(barColor)),
        )
        .child(div().text_size(11).font_medium().text_color(p.remaining <= 35 ? barColor : t.foreground).child(`${displayPct}%`));
    };

    const pastelBar = props()?.style === "pastel" || shared("layout") === "pastel-slabs";

    return h_flex()
      .size_full()
      .px(14)
      .gap(10)
      .items_center()
      .bg("#00000000")
      .text_size(11.8)
      .text_color(t.muted)
      .when(pastelBar, (el) => el.child(
        h_flex()
          .gap(4)
          .items_center()
          .pr(4)
          .children(PASTEL_STRIPS.map((c, idx) => div().w(idx === 0 ? 18 : 22).h(7).rounded(4).bg(withAlpha(c, "cc")))),
      ))
      .child(info(space?.machine ? "server" : "monitor", space?.machine ?? "This computer"))
      .when(Boolean(space?.branch), (el) => el.child(info("branch", space.branch)))
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().size(6).rounded(3).bg(needs > 0 ? t.blocked : working > 0 ? t.working : t.dim))
          .child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`)
          .when(needs > 0, (el) => el.child(div().text_color(t.blocked).child(`· ${needs} ${needs === 1 ? "needs" : "need"} you`))),
      )
      .child(div().flex_1())
      .when(providers.length > 0, (el) => el.child(
        h_flex().gap(5).items_center().children(providers.map(limitPill)),
      ))
      .child(
        pill(
          "status-studio",
          "mods/glass-status/palette.svg",
          themeLabel,
          false,
          "Open Glass Studio (Theme & Frost)",
          () => run("mod.open", { name: "glass-studio" }),
        ),
      )
      .child(
        div()
          .id("palette")
          .cursor_pointer()
          .text_color(t.dim)
          .hover((s) => s.text_color(t.foreground))
          .on_click(() => run("app.palette"))
          .child(this.hint()),
      );
  }
}
