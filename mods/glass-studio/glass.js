import { appHome, checking, readTextFile, writeTextFile } from "herdr";

export const SHIPPED = ["main", "terminals", "win98"];
export const CARDS = ["top", "sidebar", "tabs", "panel", "status"];

export const PRESETS = [
  {
    id: "tokyo-cyan",
    label: "Tokyo Cyan",
    subtitle: "Marine & cyan",
    cardRgb: "#071224",
    paneRgb: "#0a1930",
    borderRgb: "#22d3ee",
    paneBorderRgb: "#38bdf8",
    focusRgb: "#22d3ee",
    gradient: ["#13264a", "#050a14"],
    swatches: ["#0a1930", "#22d3ee", "#2dd4bf", "#fb7185"],
  },
  {
    id: "gruvbox-amber",
    label: "Gruvbox Amber",
    subtitle: "Espresso & amber",
    cardRgb: "#22160d",
    paneRgb: "#2b1d12",
    borderRgb: "#fe8019",
    paneBorderRgb: "#fabd2f",
    focusRgb: "#fe8019",
    gradient: ["#3b2514", "#120c07"],
    swatches: ["#2b1d12", "#fe8019", "#fabd2f", "#b8bb26"],
  },
  {
    id: "aurora-emerald",
    label: "Aurora Emerald",
    subtitle: "Jade & mint",
    cardRgb: "#061d17",
    paneRgb: "#09281f",
    borderRgb: "#34d399",
    paneBorderRgb: "#2dd4bf",
    focusRgb: "#34d399",
    gradient: ["#0f382b", "#040f0b"],
    swatches: ["#09281f", "#34d399", "#fbbf24", "#fb7185"],
  },
  {
    id: "catppuccin-mocha",
    label: "Cpn Mocha",
    subtitle: "Indigo & mauve",
    cardRgb: "#181825",
    paneRgb: "#1e1e2e",
    borderRgb: "#cba6f7",
    paneBorderRgb: "#b4befe",
    focusRgb: "#cba6f7",
    gradient: ["#251f3b", "#11111b"],
    swatches: ["#1e1e2e", "#cba6f7", "#a6e3a1", "#f38ba8"],
  },
  {
    id: "catppuccin-frappe",
    label: "Cpn Frappe",
    subtitle: "Nordic slate & ice",
    cardRgb: "#2a3045",
    paneRgb: "#333b54",
    borderRgb: "#85c1dc",
    paneBorderRgb: "#babbf1",
    focusRgb: "#85c1dc",
    gradient: ["#364161", "#1e2333"],
    swatches: ["#333b54", "#85c1dc", "#a6d189", "#e78284"],
  },
  {
    id: "catppuccin-macchiato",
    label: "Cpn Macchiato",
    subtitle: "Plum & flamingo",
    cardRgb: "#221d33",
    paneRgb: "#2b243f",
    borderRgb: "#f5bde6",
    paneBorderRgb: "#c6a0f6",
    focusRgb: "#f5bde6",
    gradient: ["#32274a", "#171324"],
    swatches: ["#2b243f", "#f5bde6", "#8aadf4", "#a6da95"],
  },
  {
    id: "catppuccin-sapphire",
    label: "Cpn Sapphire",
    subtitle: "Cobalt & sky",
    cardRgb: "#101d34",
    paneRgb: "#162642",
    borderRgb: "#74c7ec",
    paneBorderRgb: "#89dceb",
    focusRgb: "#74c7ec",
    gradient: ["#1a3057", "#0b1424"],
    swatches: ["#162642", "#74c7ec", "#94e2d5", "#fab387"],
  },
  {
    id: "dracula",
    label: "Dracula",
    subtitle: "Twilight & violet",
    cardRgb: "#1e1f2e",
    paneRgb: "#282a36",
    borderRgb: "#9580ff",
    paneBorderRgb: "#bd93f9",
    focusRgb: "#bd93f9",
    gradient: ["#2e294e", "#161722"],
    swatches: ["#282a36", "#bd93f9", "#8be9fd", "#50fa7b"],
  },
  {
    id: "catppuccin-dracula",
    label: "Cpn x Dracula",
    subtitle: "Midnight & mint",
    cardRgb: "#151828",
    paneRgb: "#1c2033",
    borderRgb: "#50fa7b",
    paneBorderRgb: "#8be9fd",
    focusRgb: "#50fa7b",
    gradient: ["#212945", "#0e101c"],
    swatches: ["#1c2033", "#50fa7b", "#8be9fd", "#89b4fa"],
  },
  {
    id: "dracula-material",
    label: "Dracula x Mat",
    subtitle: "Obsidian & indigo",
    cardRgb: "#13141a",
    paneRgb: "#191a21",
    borderRgb: "#7b88c2",
    paneBorderRgb: "#9580ff",
    focusRgb: "#9580ff",
    gradient: ["#232538", "#0d0e12"],
    swatches: ["#191a21", "#9580ff", "#8be9fd", "#50fa7b"],
  },
  {
    id: "tokyo-catppuccin",
    label: "Tokyo x Cpn",
    subtitle: "Indigo & pastel blue",
    cardRgb: "#12142c",
    paneRgb: "#181a38",
    borderRgb: "#7dcfff",
    paneBorderRgb: "#cba6f7",
    focusRgb: "#7dcfff",
    gradient: ["#21244d", "#0b0d1f"],
    swatches: ["#181a38", "#7dcfff", "#cba6f7", "#94e2d5"],
  },
  {
    id: "material-dark",
    label: "Material Dark",
    subtitle: "Carbon & lilac",
    cardRgb: "#202024",
    paneRgb: "#18181b",
    borderRgb: "#d0bcff",
    paneBorderRgb: "#a8c7fa",
    focusRgb: "#d0bcff",
    gradient: ["#2a2830", "#111113"],
    swatches: ["#18181b", "#d0bcff", "#a8c7fa", "#a6e3a1"],
  },
];

export const THEME_LABELS = Object.fromEntries(PRESETS.map((p) => [p.id, p.label]));

const BUILTIN_THEMES = {
  graphite: { cardRgb: "#181a1f", paneRgb: "#1f2228", borderRgb: "#9ea9bc", paneBorderRgb: "#9ea9bc", focusRgb: "#a7b4c6" },
  ink: { cardRgb: "#0e1015", paneRgb: "#14171f", borderRgb: "#8ab4f8", paneBorderRgb: "#8ab4f8", focusRgb: "#8ab4f8" },
  moss: { cardRgb: "#111a16", paneRgb: "#16211c", borderRgb: "#84c9a2", paneBorderRgb: "#84c9a2", focusRgb: "#84c9a2" },
  paper: { cardRgb: "#f2f2f5", paneRgb: "#fafafa", borderRgb: "#6e7781", paneBorderRgb: "#6e7781", focusRgb: "#0969da" },
};

export const FROSTS = [
  { id: "ultra", label: "Ultra Clear", card: "4d", pane: "70", border: "59", paneBorder: "47", focus: "cc" },
  { id: "clear", label: "Clear", card: "6b", pane: "99", border: "61", paneBorder: "4d", focus: "db" },
  { id: "balanced", label: "Balanced", card: "8a", pane: "b8", border: "66", paneBorder: "52", focus: "e3" },
  { id: "deep", label: "Deep Glass", card: "a8", pane: "d4", border: "6b", paneBorder: "59", focus: "eb" },
];

export function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  return hex.slice(0, 7) + aa;
}

export function nodesById(root) {
  const out = {};
  const walk = (n) => {
    if (n?.id) out[n.id] = n;
    (n?.children ?? []).forEach(walk);
  };
  walk(root);
  return out;
}

export function frostOf(doc) {
  const bg = nodesById(doc).sidebar?.background;
  const alpha = typeof bg === "string" && /^#[0-9a-f]{8}$/i.test(bg) ? parseInt(bg.slice(7), 16) : null;
  if (alpha === null) return "clear";
  return FROSTS.reduce((best, f) =>
    Math.abs(parseInt(f.card, 16) - alpha) < Math.abs(parseInt(best.card, 16) - alpha) ? f : best
  ).id;
}

/** Resolve glass RGB base colors from themes/<name>.json first, then built-in fallbacks. */
export async function resolvePalette(themeKey, themeColors) {
  const preset = PRESETS.find((p) => p.id === themeKey);

  if (typeof themeKey === "string" && themeKey && !themeKey.includes("/") && !themeKey.includes("..")) {
    try {
      const raw = await readTextFile(`${appHome()}/themes/${themeKey}.json`);
      if (raw) {
        const t = JSON.parse(raw);
        const bg = (t.colors?.background ?? t.background)?.slice(0, 7);
        const chrome = (t.colors?.chrome ?? bg)?.slice(0, 7);
        const accent = (t.colors?.accent ?? themeColors?.accent ?? preset?.focusRgb ?? "#a7b4c6")?.slice(0, 7);
        const border = (t.colors?.border ?? accent)?.slice(0, 7);
        const canvas = (t.colors?.canvas ?? bg)?.slice(0, 7);
        if (typeof bg === "string" && /^#[0-9a-f]{6}$/i.test(bg)) {
          return {
            id: themeKey,
            cardRgb: chrome,
            paneRgb: bg,
            borderRgb: accent,
            paneBorderRgb: border,
            focusRgb: accent,
            gradient: preset?.gradient ?? [bg, canvas],
          };
        }
      }
    } catch {}
  }

  if (preset) return preset;

  const builtin = BUILTIN_THEMES[themeKey] ?? BUILTIN_THEMES.graphite;
  const accent = typeof themeColors?.accent === "string" && /^#[0-9a-f]{6}/i.test(themeColors.accent)
    ? themeColors.accent.slice(0, 7)
    : builtin.focusRgb;
  return { id: themeKey ?? "graphite", ...builtin, focusRgb: accent, gradient: [builtin.paneRgb, builtin.cardRgb] };
}

/** Persist a single layout option in settings.json using compare-and-swap retries. */
export async function setLayoutOption(layoutName, key, value) {
  const path = `${appHome()}/settings.json`;
  for (let attempt = 0; attempt < 3; attempt++) {
    let raw = null;
    let data = {};
    try {
      raw = await readTextFile(path);
      data = raw ? JSON.parse(raw) : {};
      if (!data || typeof data !== "object" || Array.isArray(data)) return false;
    } catch {
      return false;
    }
    const layoutsMap = (data.layouts && typeof data.layouts === "object" && !Array.isArray(data.layouts))
      ? { ...data.layouts }
      : {};
    const opts = (layoutsMap[layoutName] && typeof layoutsMap[layoutName] === "object" && !Array.isArray(layoutsMap[layoutName]))
      ? { ...layoutsMap[layoutName] }
      : {};
    if (opts[key] === value) return true;
    opts[key] = value;
    layoutsMap[layoutName] = opts;
    try {
      await writeTextFile(path, JSON.stringify({ ...data, layouts: layoutsMap }, null, 2) + "\n", raw);
      return true;
    } catch {}
  }
  return false;
}

/** Apply active theme + glass clarity alpha values to an editable glass layout JSON. */
export async function syncGlassLayout({
  layoutName,
  themeKey,
  themeColors,
  frostId,
  backdropMode,
  writeThemeField = false,
}) {
  if (checking() || !layoutName || SHIPPED.includes(layoutName)) return { changed: false };
  const file = `${appHome()}/layouts/${layoutName}.json`;
  const raw = await readTextFile(file);
  if (!raw) return { changed: false };

  const d = JSON.parse(raw);
  const p = await resolvePalette(themeKey, themeColors);
  const f = FROSTS.find((x) => x.id === (frostId ?? frostOf(d))) ?? FROSTS[1];

  const cardBg = p.cardRgb + f.card;
  const cardBorder = p.borderRgb + f.border;
  const paneBg = p.paneRgb + f.pane;
  const paneBorder = p.paneBorderRgb + f.paneBorder;
  const focusBorder = p.focusRgb + f.focus;

  let changed = false;
  if (writeThemeField && p.id && d.theme !== p.id) {
    d.theme = p.id;
    changed = true;
  }
  if (backdropMode) {
    const nextBlur = backdropMode === "blur";
    const nextBg = nextBlur ? "#00000000" : { gradient: p.gradient ?? [p.paneRgb, p.cardRgb], angle: 155 };
    if (d.window_blur !== nextBlur || JSON.stringify(d.background) !== JSON.stringify(nextBg)) {
      d.window_blur = nextBlur;
      d.background = nextBg;
      changed = true;
    }
  } else if (d.window_blur === false && p.gradient) {
    const nextBg = { gradient: p.gradient, angle: 155 };
    if (JSON.stringify(d.background) !== JSON.stringify(nextBg)) {
      d.background = nextBg;
      changed = true;
    }
  }

  const byId = nodesById(d);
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

  if (!changed) return { changed: false, frostId: f.id, palette: p };
  await writeTextFile(file, JSON.stringify(d, null, 2) + "\n", raw);
  return { changed: true, frostId: f.id, palette: p };
}
