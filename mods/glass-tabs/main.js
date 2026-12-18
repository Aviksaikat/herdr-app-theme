import { View, div, svg, image } from "gpui-kit";
import { h_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, checking, run, openOverlay, theme, window, shared, layout, settings, props } from "herdr";

const PASTEL_PILLS = ["#cba6f7", "#89dceb", "#a6e3a1", "#f9e2af", "#f38ba8"];

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  return hex.slice(0, 7) + aa;
}

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

function label(tab, lead) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!lead?.program?.agent) return base;
  const live = clean(lead.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}

function savedPanels() {
  try {
    const panels = JSON.parse(localStorage.getItem("panels") ?? "{}");
    if (panels && typeof panels === "object" && !Array.isArray(panels)) return panels;
  } catch {}
  return {};
}

export default class GlassTabs extends View {
  init() {
    this.pressed = null;
    this.scroll = ScrollHandle.new();
    this.panels = savedPanels();
    this.swipe = { acc: 0, steps: 0, at: 0, last: 0 };
  }

  wheel(e) {
    if (e.delta_lines) {
      if (e.delta_lines.y) run(e.delta_lines.y > 0 ? "tab.prev" : "tab.next");
      return;
    }
    const s = this.swipe, now = Date.now();
    if (e.touch_phase === "started" || now - s.at > 250 || e.delta.y * s.acc < 0) Object.assign(s, { acc: 0, steps: 0 });
    s.at = now;
    s.acc += e.delta.y;
    const need = s.steps ? 60 : 20;
    if (Math.abs(s.acc) < need || now - s.last < 100) return;
    s.acc -= Math.sign(s.acc) * need;
    s.steps++;
    s.last = now;
    run(e.delta.y > 0 ? "tab.prev" : "tab.next");
  }

  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id;
      this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null;
        const want = enabled.includes(stored) ? stored : null;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000 };
          if (want) {
            run("layout.select", { stack: "panel-body", child: want });
            run("layout.show", { id: "panel" });
          } else {
            run("layout.hide", { id: "panel" });
          }
          return;
        }
      }
    }
    if (this.pending) {
      if (this.pending.want !== now && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    if (!checking()) localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  render() {
    const t = theme();
    const space = spaces().find((p) => p.active);
    const shown = space?.tabs ?? [];
    const active = shown.findIndex((tab) => tab.active);
    const selected = shown[active]?.id;
    const allPanes = panes();
    const isPastel = props()?.style === "pastel" || shared("layout") === "pastel-slabs";

    if (selected !== this.selected || active !== this.selectedIndex) {
      this.selected = selected;
      this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }

    const stop = (_e, cx) => cx.stop_propagation();
    const button = (id, content, labelText, action) => div()
      .id(id)
      .size(26)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(8)
      .text_color(t.dim)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(labelText)
      .on_mouse_down("left", stop)
      .on_click(action)
      .child(content);

    const item = (c, i) => {
      const lead = allPanes.find((p) => p.tab === c.id && p.program?.agent) ?? allPanes.find((p) => p.tab === c.id);
      const program = lead?.program;
      const name = label(c, lead);
      const activeBorder = withAlpha(t.accent, "88");
      const activeBg = withAlpha(t.accent, "2b");
      const pastelBase = c.status === "blocked" && !c.active
        ? "#f38ba8"
        : c.active
          ? "#fab387"
          : PASTEL_PILLS[i % PASTEL_PILLS.length];
      const tabBg = isPastel
        ? (c.active ? "#fab387e8" : withAlpha(pastelBase, "b8"))
        : (c.active ? activeBg : "#00000000");
      const tabFg = isPastel ? "#11111b" : (c.active ? t.foreground : t.muted);
      const tabLabel = isPastel ? `${String(i + 1).padStart(2, "0")} ${name.toUpperCase()}` : name;
      return h_flex()
        .id(`tab-${c.id}`)
        .h(isPastel ? 25 : 26)
        .px(isPastel ? 12 : 9)
        .gap(7)
        .rounded(isPastel ? 13 : 8)
        .items_center()
        .flex_none()
        .text_size(isPastel ? 11.5 : 12.5)
        .cursor_pointer()
        .when(i <= active, (el) => el.on_size_change((_size, cx) => {
          this.scroll.scroll_to_item(active);
          cx.notify();
        }))
        .border(1)
        .border_color(isPastel ? (c.active ? "#ffffff66" : "#00000000") : (c.active ? activeBorder : "#00000000"))
        .bg(tabBg)
        .text_color(tabFg)
        .when(isPastel || c.active, (el) => el.font_semibold())
        .when(isPastel && c.status === "blocked" && !c.active, (el) => el.loop("opacity", { from: 0.55, to: 1, period: 800 }))
        .hover((s) => isPastel ? s.opacity(0.86) : s.bg(c.active ? t.selected : t.hover).text_color(t.foreground))
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          this.pressed = c.id;
          if (e.click_count === 2) run("tab.rename", { id: c.id });
        })
        .on_mouse_up("left", () => {
          const from = this.pressed;
          this.pressed = null;
          if (from && from !== c.id && shown.some((tab) => tab.id === from)) {
            run("tab.move", { id: from, index: i + 1 });
          } else {
            run("tab.select", { id: c.id });
          }
        })
        .on_mouse_down("right", (_e, cx) => {
          cx.stop_propagation();
          openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } });
        })
        .when(Boolean(program?.icon) && !isPastel, (el) => el.child(
          div()
            .flex_none()
            .opacity(c.active ? 1 : 0.72)
            .child(program.tint ? svg(program.icon).size(14).text_color(c.active ? t.foreground : t.muted) : image(program.icon).size(14)),
        ))
        .child(div().max_w(170).truncate().child(c.zoomed ? `${tabLabel} Z` : tabLabel))
        .when(c.status === "working", (el) => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(isPastel ? "#11111b" : t.working).spin(900)))
        .when(!isPastel && (c.status === "blocked" || c.status === "done"), (el) => el.child(div().size(6).rounded(3).bg(t[c.status])))
        .when(c.active, (el) => el.child(
          div()
            .id(`close-${c.id}`)
            .text_color(isPastel ? "#11111b99" : t.dim)
            .hover((s) => s.text_color(isPastel ? "#11111b" : t.foreground))
            .on_mouse_down("left", stop)
            .on_click((_e, cx) => {
              cx.stop_propagation();
              run("tab.close", { id: c.id });
            })
            .child(svg("mods/pane/close.svg").size(12)),
        ));
    };

    const root = layout();
    const sidebar = find(root, "sidebar");
    const w = window();
    const inTopRow = !find(root, "top");
    const lightsPadding = inTopRow && w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? Math.max(8, (root.traffic_lights[0] + 64) / settings().zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0))
      : 8;

    const panel = find(root, "panel");
    const body = find(root, "panel-body");
    const enabled = shared("workspace.panels") ?? ["files", "changes"];
    this.syncPanel(space, panel, body, enabled);

    const panelButton = (id, text, iconPath) => {
      const on = panel && !panel.hidden && body?.active === id;
      return h_flex()
        .id(`panel-${id}`)
        .h(26)
        .px(8)
        .gap(5)
        .flex_none()
        .items_center()
        .rounded(8)
        .cursor_pointer()
        .text_size(12)
        .border(1)
        .border_color(on ? withAlpha(t.accent, "55") : "#00000000")
        .bg(on ? t.selected : "#00000000")
        .text_color(on ? t.foreground : t.muted)
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_mouse_down("left", stop)
        .on_click(() => {
          if (on) run("layout.hide", { id: "panel" });
          else {
            run("layout.select", { stack: "panel-body", child: id });
            run("layout.show", { id: "panel" });
          }
        })
        .child(svg(iconPath).size(14))
        .child(text);
    };

    return h_flex()
      .size_full()
      .min_w(0)
      .pr(8)
      .pl(lightsPadding)
      .gap(4)
      .items_center()
      .bg("#00000000")
      .on_window_mouse_move((e) => { if (e.pressed_button !== "left") this.pressed = null; })
      .on_mouse_up("left", () => { this.pressed = null; })
      .on_scroll_wheel((e) => this.wheel(e))
      .when(Boolean(sidebar?.hidden), (el) => el.child(
        button("restore-sidebar", svg("mods/workspace-chrome/sidebar.svg").size(15), "Show sidebar", () => {
          run("layout.show", { id: "sidebar" });
          if (find(root, "sheet-left-margin")) run("layout.hide", { id: "sheet-left-margin" });
        }),
      ))
      .child(
        h_flex()
          .id("tab-scroll")
          .flex_1()
          .min_w(0)
          .h_full()
          .items_center()
          .gap(4)
          .overflow_x_scrollbar()
          .track_scroll(this.scroll)
          .on_size_change((_size, cx) => {
            if (active >= 0) {
              this.scroll.scroll_to_item(active);
              cx.notify();
            }
          })
          .children(shown.map(item)),
      )
      .when(isPastel, (el) => el.child(
        div()
          .id("tab-new")
          .h(25)
          .px(11)
          .flex()
          .flex_none()
          .items_center()
          .justify_center()
          .rounded(13)
          .cursor_pointer()
          .bg("#ffffff24")
          .text_color(t.foreground)
          .text_size(13)
          .font_semibold()
          .hover((s) => s.bg("#cba6f7b8").text_color("#11111b"))
          .tooltip("New tab")
          .on_mouse_down("left", stop)
          .on_click(() => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }))
          .child("+"),
      ))
      .when(!isPastel, (el) => el.child(button("tab-new", svg("mods/workspace-chrome/plus.svg").size(14), "New tab", () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }))))
      .when(enabled.includes("files"), (el) => el.child(panelButton("files", "Files", "mods/files/file.svg")))
      .when(enabled.includes("changes"), (el) => el.child(panelButton("changes", "Changes", "mods/changes/changes.svg")))
      .when(w?.buttons, (el) => el
        .child(button("minimize", w.platform === "windows" ? svg("mods/tabs/win-min.svg").size(16) : "−", "Minimize", () => run("window.minimize")))
        .child(button("maximize", w.platform === "windows" ? svg(`mods/tabs/${w.maximized ? "win-restore" : "win-max"}.svg`).size(16) : "□", "Maximize", () => run("window.maximize")))
        .child(button("close-window", w.platform === "windows" ? svg("mods/tabs/win-close.svg").size(16) : svg("mods/pane/close.svg").size(13), "Close window", () => run("window.close"))));
  }
}
