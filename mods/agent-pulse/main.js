import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  agents, terminals, panes, spaces, focused, theme, placement,
  layoutOptions, layout, props, closeOverlay, run, exec, window, checking,
} from "herdr";

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();

function withAlpha(hex, aa) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  return hex.slice(0, 7) + aa;
}

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint
    ? svg(p.icon).size(size).flex_none().text_color(color)
    : image(p.icon).w(size).h(size).flex_none();
}

function activePlace() {
  const space = spaces().find((s) => s.active);
  if (!space) return null;
  const f = focused();
  const allPanes = panes();
  const fp = f?.pane ? allPanes.find((p) => p.pane === f.pane) : null;
  const tabIds = new Set((space.tabs ?? []).map((t) => t.id));
  const cwd = fp?.cwd || f?.cwd || allPanes.find((p) => tabIds.has(p.tab) && p.cwd)?.cwd || space.folder;
  return cwd ? { spaceId: space.id, name: space.name, machine: space.machine ?? null, cwd } : null;
}

function parseShortstat(text) {
  const ins = /(\d+)\s+insertion/.exec(text ?? "");
  const del = /(\d+)\s+deletion/.exec(text ?? "");
  return { ins: ins ? Number(ins[1]) : 0, del: del ? Number(del[1]) : 0 };
}

export default class AgentPulse extends View {
  init(_props, cx) {
    this.git = null;
    this.gitKey = null;
    this.polling = false;
    this.timerTask = null;
    this.startTimer(cx);
  }

  shouldPoll() {
    if (checking()) return false;
    if (window()?.visible === false) return false;
    const place = placement();
    if (place !== null && layoutOptions().pulse_drawer !== true) return false;
    return true;
  }

  stopTimer() {
    this.timerTask?.cancel();
    this.timerTask = null;
  }

  startTimer(cx) {
    if (this.timerTask || checking() || !this.shouldPoll()) return;
    this.timerTask = cx.timer.every(4000, (cx) => {
      if (!this.shouldPoll()) {
        this.stopTimer();
        return;
      }
      this.refreshGit(cx);
    });
    this.refreshGit(cx);
  }

  refreshGit(cx) {
    if (this.polling || !this.shouldPoll()) return;
    const loc = activePlace();
    if (!loc) {
      if (this.git !== null) {
        this.git = null;
        this.gitKey = null;
        cx.notify();
      }
      return;
    }
    const key = JSON.stringify([loc.machine, loc.cwd]);
    this.polling = true;
    cx.spawn(async (cx) => {
      try {
        const [st, diff] = await Promise.all([
          exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-b"], { cwd: loc.cwd, on: loc.machine, timeout: 4000 }),
          exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "diff", "--shortstat"], { cwd: loc.cwd, on: loc.machine, timeout: 4000 }),
        ]);
        if (st.code !== 0) {
          this.git = null;
          this.gitKey = key;
        } else {
          const lines = st.stdout.split("\n").filter(Boolean);
          const headLine = lines[0]?.startsWith("## ") ? lines.shift().slice(3) : "";
          const branch = headLine.split("...")[0].replace(/^No commits yet on /, "") || "(detached)";
          const files = lines.map((line) => ({
            code: line.slice(0, 2).trim() || "M",
            path: line.slice(3),
          }));
          const stats = diff.code === 0 ? parseShortstat(diff.stdout) : { ins: 0, del: 0 };
          this.git = { branch, dirty: files.length, files: files.slice(0, 5), ...stats, label: loc.name };
          this.gitKey = key;
        }
      } catch {
        // Keep previous snapshot when transient git/remote errors occur.
      } finally {
        this.polling = false;
        cx.notify();
      }
    });
  }

  agentTitle(a, tabsById, allPanes) {
    const tab = tabsById.get(a.tab);
    const pane = allPanes.find((p) => p.pane === a.pane);
    const live = clean(pane?.title || a.title);
    const prog = a.program?.name;
    const isPath = /^[~/]|^[A-Za-z]:\\/.test(live);
    if (tab?.named) return tab.name;
    if (live && live !== a.address && live !== prog && !isPath) return live;
    return prog || a.space_name || a.address;
  }

  peekColumn(t, counts) {
    const badge = (bg, fg, label, tip) => h_flex()
      .w(30)
      .h(22)
      .rounded(6)
      .items_center()
      .justify_center()
      .bg(bg)
      .text_size(11)
      .font_semibold()
      .text_color(fg)
      .tooltip(tip)
      .child(label);

    return v_flex()
      .w(42)
      .flex_none()
      .py(6)
      .gap(6)
      .items_center()
      .when(counts.blocked > 0, (el) => el.child(
        badge(withAlpha(t.blocked, "28"), t.blocked, `!${counts.blocked}`, `${counts.blocked} need you`),
      ))
      .when(counts.working > 0, (el) => el.child(
        h_flex()
          .w(30)
          .h(22)
          .rounded(6)
          .gap(3)
          .items_center()
          .justify_center()
          .bg(withAlpha(t.working, "20"))
          .tooltip(`${counts.working} working`)
          .child(svg("mods/workspace-chrome/spinner.svg").size(10).text_color(t.working).spin(900))
          .child(div().text_size(10.5).font_semibold().text_color(t.working).child(String(counts.working))),
      ))
      .when(counts.done > 0, (el) => el.child(
        badge(withAlpha(t.done, "22"), t.done, `✓${counts.done}`, `${counts.done} done`),
      ))
      .child(
        badge(
          t.raised,
          t.muted,
          String(counts.total),
          `${counts.total} ${counts.total === 1 ? "agent" : "agents"}`,
        ),
      )
      .when(Boolean(this.git), (el) => el.child(
        badge(
          this.git.dirty > 0 ? withAlpha(t.accent, "24") : t.raised,
          this.git.dirty > 0 ? t.accent : t.dim,
          this.git.dirty > 0 ? `±${this.git.dirty}` : "✓",
          this.git.dirty > 0 ? `${this.git.dirty} changed files on ${this.git.branch}` : `Clean on ${this.git.branch}`,
        ),
      ));
  }

  bodyContent(t, list, tabsById, allPanes, allTerminals, isWindow) {
    const stop = (_e, cx) => cx.stop_propagation();
    const sorted = [...list].sort((a, b) => (RANK[b.status] ?? 0) - (RANK[a.status] ?? 0) || b.seq - a.seq);
    const subCounts = new Map();
    for (const term of allTerminals) {
      if (term.parent && term.state === "live") {
        subCounts.set(term.parent, (subCounts.get(term.parent) ?? 0) + 1);
      }
    }
    const panelExists = Boolean(find(layout(), "panel-body"));

    return v_flex()
      .flex_1()
      .min_w(0)
      .p(10)
      .gap(8)
      .child(
        h_flex()
          .items_center()
          .justify_between()
          .child(div().text_size(12).font_semibold().text_color(t.foreground).child("Agent & Git Pulse"))
          .when(isWindow, (el) => el.child(
            div()
              .id("pulse-close")
              .p(3)
              .rounded(5)
              .cursor_pointer()
              .text_color(t.dim)
              .hover((s) => s.bg(t.hover).text_color(t.foreground))
              .on_mouse_down("left", stop)
              .on_click(() => closeOverlay(props().overlay))
              .child(svg("mods/pane/close.svg").size(12)),
          )),
      )
      .child(
        v_flex()
          .gap(3)
          .when(sorted.length === 0, (el) => el.child(
            div().py(4).text_size(11.5).text_color(t.dim).child("No active agents reporting status."),
          ))
          .children(sorted.slice(0, 6).map((a) => {
            const title = this.agentTitle(a, tabsById, allPanes);
            const subs = subCounts.get(a.address) ?? 0;
            const pic = icon(a.program, 13, a.focused ? t.foreground : t.muted);
            const statusColor = t[a.status] ?? t.dim;
            return h_flex()
              .id(`pulse-ag-${a.address}`)
              .min_h(34)
              .py(4)
              .px(7)
              .gap(8)
              .rounded(7)
              .items_center()
              .cursor_pointer()
              .bg(a.focused ? t.selected : "#00000000")
              .hover((s) => s.bg(t.hover))
              .on_mouse_down("left", stop)
              .on_click(() => run("pane.focus", { pane: a.pane }))
              .when(Boolean(pic), (el) => el.child(pic))
              .child(
                v_flex()
                  .flex_1()
                  .min_w(0)
                  .child(div().truncate().text_size(12).text_color(a.focused ? t.foreground : t.muted).child(title))
                  .when(Boolean(a.space_name), (el) => el.child(
                    div().truncate().text_size(10).text_color(t.dim).child(subs > 0 ? `${a.space_name} · +${subs}` : a.space_name),
                  )),
              )
              .when(a.status === "working", (el) => el.child(svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(t.working).spin(900)))
              .when(a.status === "blocked", (el) => el.child(
                div().px(5).py(1).rounded(4).bg(withAlpha(t.blocked, "26")).text_size(10).font_semibold().text_color(t.blocked).child("Needs"),
              ))
              .when(a.status === "done" || a.status === "idle", (el) => el.child(
                div().size(6).rounded(3).flex_none().bg(a.status === "done" ? statusColor : "#00000000")
                  .when(a.status === "idle", (dot) => dot.border_1().border_color(t.idle ?? t.dim)),
              ));
          })),
      )
      .when(Boolean(this.git), (el) => el.child(
        v_flex()
          .pt(7)
          .gap(4)
          .border_t(1)
          .border_color(t.border)
          .child(
            h_flex()
              .id("pulse-git-head")
              .items_center()
              .justify_between()
              .gap(6)
              .when(panelExists, (row) => row.cursor_pointer().rounded(5).px(4).py(2).hover((s) => s.bg(t.hover))
                .on_mouse_down("left", stop)
                .on_click(() => {
                  run("layout.select", { stack: "panel-body", child: "changes" });
                  run("layout.show", { id: "panel" });
                }))
              .child(
                h_flex()
                  .gap(5)
                  .min_w(0)
                  .items_center()
                  .child(svg("mods/workspace-chrome/branch.svg").size(12).flex_none().text_color(t.dim))
                  .child(div().truncate().text_size(11.5).font_medium().text_color(t.foreground).child(this.git.branch)),
              )
              .child(
                h_flex()
                  .gap(5)
                  .flex_none()
                  .text_size(11)
                  .when(this.git.ins > 0, (x) => x.child(div().text_color(t.done).child(`+${this.git.ins}`)))
                  .when(this.git.del > 0, (x) => x.child(div().text_color(t.blocked).child(`-${this.git.del}`)))
                  .when(this.git.dirty === 0, (x) => x.child(div().text_color(t.dim).child("clean"))),
              ),
          )
          .children(this.git.files.map((f) => h_flex()
            .px(4)
            .gap(6)
            .items_center()
            .text_size(11)
            .child(div().w(16).flex_none().text_color(f.code.includes("?") ? t.working : t.accent).child(f.code))
            .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(f.path))))
          .when(this.git.dirty > this.git.files.length, (x) => x.child(
            div().px(4).text_size(10.5).text_color(t.dim).child(`+${this.git.dirty - this.git.files.length} more files`),
          )),
      ));
  }

  render(cx) {
    const place = placement();
    const isWindow = place === null;
    if (!isWindow && layoutOptions().pulse_drawer !== true) {
      this.stopTimer();
      return div();
    }

    if (this.shouldPoll()) this.startTimer(cx);
    else this.stopTimer();
    const loc = activePlace();
    const locKey = loc ? JSON.stringify([loc.machine, loc.cwd]) : null;
    if (locKey !== this.gitKey && this.shouldPoll()) this.refreshGit(cx);

    const t = theme();
    const list = agents();
    const allPanes = panes();
    const allTerminals = terminals();
    const tabsById = new Map(spaces().flatMap((s) => s.tabs ?? []).map((tab) => [tab.id, tab]));
    const counts = {
      total: list.length,
      blocked: list.filter((a) => a.status === "blocked").length,
      working: list.filter((a) => a.status === "working").length,
      done: list.filter((a) => a.status === "done").length,
    };

    if (!isWindow && !place.vertical) {
      return h_flex()
        .id("agent-pulse")
        .px(10)
        .py(4)
        .gap(10)
        .items_center()
        .text_size(11.5)
        .child(div().font_semibold().text_color(t.foreground).child("Pulse"))
        .child(div().text_color(t.muted).child(`${counts.total} agents`))
        .when(counts.blocked > 0, (el) => el.child(div().text_color(t.blocked).child(`${counts.blocked} needs you`)))
        .when(counts.working > 0, (el) => el.child(div().text_color(t.working).child(`${counts.working} working`)))
        .when(Boolean(this.git), (el) => el.child(div().text_color(t.dim).child(`${this.git.branch} (${this.git.dirty})`)));
    }

    const body = this.bodyContent(t, list, tabsById, allPanes, allTerminals, isWindow);
    if (isWindow) {
      return v_flex().id("agent-pulse").w_full().bg(t.popover).child(body);
    }

    const peek = this.peekColumn(t, counts);
    const onRight = place.edge === "right";
    const divider = div().w(1).self_stretch().bg(t.border);
    return h_flex()
      .id("agent-pulse")
      .w(292)
      .items_stretch()
      .when(onRight, (el) => el.child(body).child(divider).child(peek))
      .when(!onRight, (el) => el.child(peek).child(divider).child(body));
  }
}
