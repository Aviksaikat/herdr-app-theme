import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle } from "gpui-base";
import {
  spaces, agents, machines, layout, layoutOptions, props, run, openOverlay, closeOverlay,
  setShared, shared, setAgentOrder, theme, window, checking, keys,
} from "herdr";

const DEFAULT_WIDTH = 232;
const RAIL_WIDTH = 76;
const SLAB_CYCLE = ["#ffcc99d9", "#cc99ccd9", "#e06055d9", "#99ccffd9", "#9999ffd9"];
const RIBBON_COLORS = ["#ff9900e0", "#d95a50db", "#cc99cce0", "#ffcc99d9", "#99ccffe0"];
const DARK_INK = "#11111b";

const STATUS_META = {
  working: { color: "#99ccff", label: "WORKING", pulse: false },
  blocked: { color: "#ff5544", label: "NEEDS YOU", pulse: true },
  done: { color: "#ffcc66", label: "DONE", pulse: false },
  idle: { color: "#9999ff", label: "STANDING BY", pulse: false },
};

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  return hex.slice(0, 7) + aa;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function clockNow() {
  const d = new Date();
  const h24 = d.getHours();
  const h12 = h24 % 12 || 12;
  const period = h24 >= 12 ? "PM" : "AM";
  return `${h12}:${pad2(d.getMinutes())} ${period}`;
}

function icon(name, size) {
  return svg(`mods/workspace-chrome/${name}.svg`).size(size).flex_none();
}

function widthKey() {
  return JSON.stringify(["sidebar.width", shared("layout") ?? "pastel-slabs"]);
}

function toggleSidebar() {
  const sidebar = findNode(layout(), "sidebar");
  if (!sidebar) return;
  const w = sidebar.size?.px ?? DEFAULT_WIDTH;
  const isExpanded = !sidebar.hidden && w >= 160;
  if (!isExpanded) {
    const remembered = shared(widthKey());
    const target = typeof remembered === "number" && remembered >= 160 ? remembered : DEFAULT_WIDTH;
    run("layout.resize", { id: "sidebar", px: target });
    if (sidebar.hidden) run("layout.show", { id: "sidebar" });
    return;
  }
  setShared(widthKey(), w);
  if (layoutOptions().sidebar_button === "hide") run("layout.hide", { id: "sidebar" });
  else run("layout.resize", { id: "sidebar", px: RAIL_WIDTH });
}

function spaceBadge(s, idx) {
  if (layoutOptions().space_marks === "letter") {
    const ch = [...(s.name?.trim() || "S")][0] ?? "S";
    return ch.toUpperCase();
  }
  return pad2(idx + 1);
}

export default class PastelSlabs extends View {
  init(_props, cx) {
    const opts = props();
    this.part = opts?.part ?? "side";
    this.spaceScroll = ScrollHandle.new();
    this.crewScroll = ScrollHandle.new();
    if (this.part === "machines") {
      this.handle = cx.focus_handle();
      this.handle.focus();
    }
    if (checking()) return;
    if (this.part === "top") {
      cx.timer.every(15000, (cx) => {
        if (window()?.visible !== false) cx.notify();
      });
    }
  }

  /** Top LCARS command arm: left peach cap + pastel ribbon + space readout + clock. */
  renderTop(t) {
    const list = spaces();
    const active = list.find((s) => s.active) ?? list[0];
    const sidebar = findNode(layout(), "sidebar");
    const sidePx = sidebar?.hidden ? 0 : (sidebar?.size?.px ?? DEFAULT_WIDTH);
    const expanded = !sidebar?.hidden && sidePx >= 160;
    const capWidth = expanded ? sidePx : Math.max(sidePx, RAIL_WIDTH);
    const hostLabel = (active?.machine ?? "THIS COMPUTER").toUpperCase();
    const spaceTitle = (active?.name ?? "WORKSPACE").toUpperCase();

    return h_flex()
      .size_full()
      .items_center()
      .gap(10)
      .pr(14)
      .bg("#00000000")
      .child(
        h_flex()
          .w(capWidth)
          .h_full()
          .flex_none()
          .rounded_tl(14)
          .rounded_bl(8)
          .bg("#ff9900e6")
          .text_color(DARK_INK)
          .px(10)
          .pb(6)
          .items_end()
          .justify_end()
          .when(expanded, (el) => el.child(
            div().text_size(10.5).font_bold().truncate().child(hostLabel),
          )),
      )
      .child(
        h_flex()
          .flex_1()
          .min_w(0)
          .h(18)
          .gap(5)
          .items_center()
          .children(RIBBON_COLORS.map((c, idx) => {
            const isLast = idx === RIBBON_COLORS.length - 1;
            const seg = div()
              .h_full()
              .bg(c)
              .when(isLast, (el) => el.rounded_r(9))
              .when(idx === 0, (el) => el.rounded_l(4));
            if (idx === 3) return seg.flex_1().min_w(28);
            const widths = [88, 56, 66, 0, 50];
            return seg.w(widths[idx] ?? 56).flex_none();
          })),
      )
      .child(
        h_flex()
          .flex_none()
          .gap(10)
          .items_center()
          .child(
            div()
              .px(8)
              .py(3)
              .rounded(7)
              .bg("#0f111a88")
              .border(1)
              .border_color("#ff990088")
              .text_size(12.5)
              .font_bold()
              .text_color("#ff9900")
              .child(spaceTitle),
          )
          .child(
            div()
              .px(7)
              .py(3)
              .rounded(6)
              .bg("#0f111a70")
              .text_size(12)
              .font_bold()
              .text_color("#ffcc66")
              .child(clockNow()),
          ),
      );
  }

  renderMachinesPopup(t) {
    const list = machines();
    return v_flex()
      .id("pastel-machines")
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape") {
          closeOverlay(props().overlay);
          cx.stop_propagation();
        }
      })
      .w_full()
      .p(12)
      .gap(6)
      .bg(t.popover)
      .child(
        h_flex()
          .h(26)
          .px(10)
          .rounded(9)
          .bg("#cc99cce0")
          .text_color(DARK_INK)
          .items_center()
          .text_size(11)
          .font_bold()
          .child("NEW SPACE ON"),
      )
      .child(
        h_flex()
          .id("machine-local")
          .h(34)
          .px(10)
          .rounded(9)
          .cursor_pointer()
          .bg("#ff9900eb")
          .text_color(DARK_INK)
          .items_center()
          .text_size(12)
          .font_bold()
          .hover((s) => s.opacity(0.86))
          .on_click(() => {
            closeOverlay(props().overlay);
            run("space.new", {});
          })
          .child("THIS COMPUTER"),
      )
      .children(list.map((m, idx) => {
        const ready = m.ready !== false;
        const fill = ready ? SLAB_CYCLE[idx % SLAB_CYCLE.length] : "#ffffff1c";
        const fg = ready ? DARK_INK : t.dim;
        return h_flex()
          .id(`machine-${m.name}`)
          .h(34)
          .px(10)
          .rounded(9)
          .items_center()
          .justify_between()
          .bg(fill)
          .text_color(fg)
          .text_size(12)
          .font_bold()
          .when(ready, (el) => el.cursor_pointer().hover((s) => s.opacity(0.86)).on_click(() => {
            closeOverlay(props().overlay);
            run("space.new", { machine: m.name });
          }))
          .child(div().truncate().child(m.name.toUpperCase()))
          .when(!ready && Boolean(m.state), (el) => el.child(div().text_size(10).child(String(m.state).toUpperCase())));
      }));
  }

  openNewSpace() {
    const list = machines();
    if (list.length === 0) {
      run("space.new", {});
      return;
    }
    openOverlay({
      mod: "pastel-slabs",
      kind: "popup",
      width: 230,
      height: 112 + list.length * 40,
      props: { part: "machines" },
    });
  }

  renderRail(t, spaceList, agentList, blockedSpaces) {
    return v_flex()
      .size_full()
      .py(8)
      .px(8)
      .gap(6)
      .items_center()
      .bg("#00000000")
      .child(
        v_flex()
          .id("rail-spaces")
          .flex_1()
          .min_h(0)
          .w_full()
          .gap(5)
          .items_center()
          .overflow_y_scrollbar()
          .mode("hover")
          .track_scroll(this.spaceScroll)
          .children(spaceList.map((s, idx) => {
            const blocked = blockedSpaces.has(s.id);
            const fill = blocked ? "#ff5544eb" : s.active ? "#ff9900eb" : SLAB_CYCLE[idx % SLAB_CYCLE.length];
            return h_flex()
              .id(`rail-space-${s.id}`)
              .w(54)
              .h(30)
              .flex_none()
              .rounded(9)
              .items_center()
              .justify_center()
              .cursor_pointer()
              .bg(fill)
              .text_color(DARK_INK)
              .text_size(12)
              .font_bold()
              .tooltip(s.name)
              .when(blocked && !s.active, (el) => el.loop("opacity", { from: 0.55, to: 1, period: 900 }))
              .hover((el) => el.opacity(0.86))
              .on_click(() => run("space.select", { id: s.id }))
              .on_mouse_down("right", (_e, cx) => {
                cx.stop_propagation();
                openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "space", target: { id: s.id } } });
              })
              .child(spaceBadge(s, idx));
          })),
      )
      .child(
        h_flex()
          .id("rail-new-space")
          .w(54)
          .h(26)
          .flex_none()
          .rounded(8)
          .items_center()
          .justify_center()
          .cursor_pointer()
          .bg("#666688cc")
          .text_color("#eef0f8")
          .text_size(13)
          .font_bold()
          .hover((el) => el.bg("#9999ffe0").text_color(DARK_INK))
          .tooltip("New space")
          .on_click(() => this.openNewSpace())
          .child("+"),
      )
      .when(agentList.length > 0, (el) => el.child(
        v_flex()
          .w_full()
          .gap(4)
          .items_center()
          .pt(4)
          .border_t(1)
          .border_color(t.border)
          .children(agentList.slice(0, 6).map((a) => {
            const st = STATUS_META[a.status] ?? { color: "#9399b2", pulse: false };
            return h_flex()
              .id(`rail-agent-${a.address}`)
              .w(54)
              .h(28)
              .rounded(8)
              .px(7)
              .items_center()
              .justify_between()
              .cursor_pointer()
              .bg(a.focused ? "#0f111a9c" : "#0f111a66")
              .tooltip(`${a.program?.name ?? "Agent"} · ${a.tab_name}`)
              .hover((s) => s.bg("#0f111a8c"))
              .on_click(() => run("agent.focus", { terminal: a.address }))
              .child(
                a.program?.icon
                  ? (a.program.tint
                    ? svg(a.program.icon).size(13).text_color(t.foreground)
                    : image(a.program.icon).size(13))
                  : div().size(10).rounded(5).bg(st.color),
              )
              .child(
                div()
                  .size(7)
                  .rounded(4)
                  .bg(st.color)
                  .when(st.pulse, (el) => el.loop("opacity", { from: 0.4, to: 1, period: 700 })),
              );
          })),
      ))
      .child(
        h_flex()
          .w_full()
          .pt(4)
          .gap(4)
          .items_center()
          .justify_center()
          .child(
            div()
              .id("rail-expand")
              .size(26)
              .flex()
              .items_center()
              .justify_center()
              .rounded(7)
              .cursor_pointer()
              .text_color(t.muted)
              .hover((el) => el.bg(t.hover).text_color(t.foreground))
              .tooltip("Expand sidebar")
              .on_click(toggleSidebar)
              .child("»"),
          )
          .child(
            div()
              .id("rail-settings")
              .size(26)
              .flex()
              .items_center()
              .justify_center()
              .rounded(7)
              .cursor_pointer()
              .text_color(t.muted)
              .hover((el) => el.bg(t.hover).text_color(t.foreground))
              .tooltip("Settings")
              .on_click(() => run("app.settings"))
              .child(icon("settings", 14)),
          ),
      );
  }

  /** Scrollable frosted pastel Space slabs + Crew rows + Menu cap. */
  renderSide(t) {
    const root = layout();
    const sidebar = findNode(root, "sidebar");
    const width = sidebar?.size?.px ?? DEFAULT_WIDTH;
    const spaceList = spaces();
    const rawAgents = agents();
    const hideHelpers = layoutOptions().helpers === "folded";
    const agentList = hideHelpers ? rawAgents.filter((a) => !a.parent) : rawAgents;
    setAgentOrder(agentList.map((a) => a.address));

    const blockedSpaces = new Set(
      rawAgents.filter((a) => a.status === "blocked").map((a) => a.space),
    );

    if (width < 160) return this.renderRail(t, spaceList, agentList, blockedSpaces);

    const stop = (_e, cx) => cx.stop_propagation();

    const spaceBoxH = Math.min(210, Math.max(34, spaceList.length * 39 - 5));

    return v_flex()
      .size_full()
      .p(10)
      .gap(8)
      .bg("#00000000")
      .child(
        h_flex()
          .h(26)
          .px(10)
          .flex_none()
          .rounded(9)
          .items_center()
          .justify_between()
          .bg("#ff9966e0")
          .text_color(DARK_INK)
          .text_size(11)
          .font_bold()
          .child("SPACES")
          .child(pad2(spaceList.length)),
      )
      .child(
        v_flex()
          .id("pastel-spaces")
          .h(spaceBoxH)
          .flex_none()
          .gap(5)
          .overflow_y_scrollbar()
          .mode("hover")
          .track_scroll(this.spaceScroll)
          .children(spaceList.map((s, idx) => {
            const blocked = blockedSpaces.has(s.id);
            const fill = blocked ? "#ff5544eb" : s.active ? "#ff9900eb" : SLAB_CYCLE[idx % SLAB_CYCLE.length];
            const tag = spaceBadge(s, idx);
            return h_flex()
              .id(`space-${s.id}`)
              .h(34)
              .px(10)
              .flex_none()
              .rounded(10)
              .items_center()
              .justify_between()
              .gap(6)
              .cursor_pointer()
              .bg(fill)
              .text_color(DARK_INK)
              .when(blocked && !s.active, (el) => el.loop("opacity", { from: 0.55, to: 1, period: 900 }))
              .hover((el) => el.opacity(0.88))
              .on_click(() => run("space.select", { id: s.id }))
              .on_mouse_down("right", (_e, cx) => {
                cx.stop_propagation();
                openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "space", target: { id: s.id } } });
              })
              .child(div().text_size(11).font_bold().opacity(0.75).child(tag))
              .child(div().min_w(0).truncate().text_size(12.5).font_bold().child(s.name.toUpperCase()));
          })),
      )
      .child(
        h_flex()
          .id("pastel-new-space")
          .h(28)
          .px(10)
          .flex_none()
          .rounded(9)
          .items_center()
          .justify_center()
          .cursor_pointer()
          .bg("#666688c4")
          .border(1)
          .border_color("#ffffff24")
          .text_color("#eef0f8")
          .text_size(11.5)
          .font_bold()
          .hover((el) => el.bg("#9999ffe0").text_color(DARK_INK))
          .on_click(() => this.openNewSpace())
          .child("+ NEW SPACE"),
      )
      .child(
        h_flex()
          .h(26)
          .px(10)
          .flex_none()
          .rounded(9)
          .items_center()
          .justify_between()
          .bg("#cc99cce0")
          .text_color(DARK_INK)
          .text_size(11)
          .font_bold()
          .child("CREW")
          .child(pad2(agentList.length)),
      )
      .child(
        v_flex()
          .id("pastel-crew")
          .flex_1()
          .min_h(0)
          .gap(5)
          .overflow_y_scrollbar()
          .mode("hover")
          .track_scroll(this.crewScroll)
          .when(agentList.length === 0, (el) => el.child(
            div().px(6).py(8).text_size(11.5).text_color(t.dim).child("Agents appear here when active."),
          ))
          .children(agentList.map((a) => {
            const st = STATUS_META[a.status] ?? { color: "#9399b2", label: "ACTIVE", pulse: false };
            const title = `${a.program?.name ?? "Agent"} · ${a.tab_name}`.toUpperCase();
            const sub = `${st.label} · ${(a.space_name ?? "").toUpperCase()}`;
            return h_flex()
              .id(`crew-${a.address}`)
              .h(40)
              .flex_none()
              .rounded(9)
              .overflow_hidden()
              .gap(8)
              .pr(8)
              .items_center()
              .cursor_pointer()
              .bg(a.focused ? "#0f111aa8" : "#0f111a73")
              .border(1)
              .border_color(a.focused ? withAlpha(st.color, "88") : "#ffffff1c")
              .hover((el) => el.bg("#0f111a96"))
              .on_click(() => run("agent.focus", { terminal: a.address }))
              .on_mouse_down("right", (_e, cx) => {
                cx.stop_propagation();
                openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "pane", target: { pane: a.pane, terminal: a.address } } });
              })
              .child(
                div()
                  .w(9)
                  .h_full()
                  .flex_none()
                  .bg(st.color)
                  .when(st.pulse, (el) => el.loop("opacity", { from: 0.4, to: 1, period: 700 })),
              )
              .child(
                v_flex()
                  .flex_1()
                  .min_w(0)
                  .gap(2)
                  .child(div().text_size(11).font_semibold().text_color(a.focused ? "#ff9900" : "#ffcc99").truncate().child(title))
                  .child(div().text_size(9.8).font_medium().text_color(st.color).truncate().child(sub)),
              );
          })),
      )
      .child(
        h_flex()
          .id("pastel-menu-cap")
          .h(34)
          .px(10)
          .flex_none()
          .rounded(11)
          .items_center()
          .justify_between()
          .cursor_pointer()
          .bg("#7a7aa0d9")
          .text_color(DARK_INK)
          .hover((el) => el.bg("#9999ffe0"))
          .on_click(() => openOverlay({ mod: "menu", kind: "popup", width: 210, props: { tab: "global" } }))
          .child(
            h_flex()
              .gap(8)
              .items_center()
              .child(
                div()
                  .id("pastel-settings-btn")
                  .size(22)
                  .flex()
                  .items_center()
                  .justify_center()
                  .rounded(6)
                  .cursor_pointer()
                  .hover((el) => el.bg("#00000018"))
                  .tooltip("Settings")
                  .on_mouse_down("left", stop)
                  .on_click((_e, cx) => {
                    cx.stop_propagation();
                    run("app.settings");
                  })
                  .child(icon("settings", 14)),
              )
              .child(div().text_size(12).font_bold().child("MENU")),
          )
          .child(
            div()
              .id("pastel-fold-btn")
              .size(22)
              .flex()
              .items_center()
              .justify_center()
              .rounded(6)
              .cursor_pointer()
              .hover((el) => el.bg("#00000018"))
              .tooltip(layoutOptions().sidebar_button === "hide" ? "Hide sidebar" : "Fold sidebar")
              .on_mouse_down("left", stop)
              .on_click((_e, cx) => {
                cx.stop_propagation();
                toggleSidebar();
              })
              .child(icon("sidebar", 14)),
          ),
      );
  }

  render() {
    const t = theme();
    switch (this.part) {
      case "top":
        return this.renderTop(t);
      case "machines":
        return this.renderMachinesPopup(t);
      default:
        return this.renderSide(t);
    }
  }
}
