import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import {
  spaces, agents, theme, settings, layoutOptions, shared,
  run, window, keys, appHome, readTextFile, writeTextFile, checking, notify,
} from "herdr";

const SHIPPED = ["main", "terminals", "win98"];
const CARDS = ["sidebar", "tabs", "panel", "status"];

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

export default class GlassStatus extends View {
  init() {
    this.lastSyncKey = null;
    this.pendingSync = null;
    this.syncing = false;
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

  togglePulse(cx) {
    if (checking()) return;
    const layoutName = shared("layout");
    if (!layoutName) return;
    const nextValue = !(layoutOptions().pulse_drawer === true);
    const path = `${appHome()}/settings.json`;
    cx.spawn(async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        let raw = null;
        let data = {};
        try {
          raw = await readTextFile(path);
          data = raw ? JSON.parse(raw) : {};
          if (!data || typeof data !== "object" || Array.isArray(data)) return;
        } catch {
          return;
        }
        const layoutsMap = (data.layouts && typeof data.layouts === "object" && !Array.isArray(data.layouts))
          ? { ...data.layouts }
          : {};
        const currentOpts = (layoutsMap[layoutName] && typeof layoutsMap[layoutName] === "object" && !Array.isArray(layoutsMap[layoutName]))
          ? { ...layoutsMap[layoutName] }
          : {};
        currentOpts.pulse_drawer = nextValue;
        layoutsMap[layoutName] = currentOpts;
        try {
          await writeTextFile(path, JSON.stringify({ ...data, layouts: layoutsMap }, null, 2) + "\n", raw);
          return;
        } catch {}
      }
      notify({ title: "Couldn't toggle Agent Pulse", level: "error" });
    });
  }

  render(cx) {
    const t = theme();
    const space = spaces().find((s) => s.active);
    const list = agents();
    const needs = list.filter((a) => a.status === "blocked").length;
    const working = list.filter((a) => a.status === "working").length;
    const opts = layoutOptions();
    const hasPulseOption = typeof opts.pulse_drawer === "boolean";
    const pulseOn = opts.pulse_drawer === true;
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

    return h_flex()
      .size_full()
      .px(14)
      .gap(14)
      .items_center()
      .bg("#00000000")
      .text_size(11.8)
      .text_color(t.muted)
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
      .when(hasPulseOption, (el) => el.child(
        pill(
          "status-pulse",
          "mods/glass-status/activity.svg",
          "Pulse",
          pulseOn,
          pulseOn ? "Hide Agent & Git Pulse drawer" : "Show Agent & Git Pulse drawer",
          (_e, cx) => this.togglePulse(cx),
        ),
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
