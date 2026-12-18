import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  props, closeOverlay, theme, shared, layoutOptions, settings,
  appHome, readTextFile, checking, run,
} from "herdr";
import {
  SHIPPED, PRESETS, FROSTS, frostOf, setLayoutOption, syncGlassLayout,
} from "./glass.js";

function chunk(list, size) {
  const rows = [];
  for (let i = 0; i < list.length; i += size) rows.push(list.slice(i, i + size));
  return rows;
}

export default class GlassStudio extends View {
  init(_props, cx) {
    this.preset = "catppuccin-mocha";
    this.frost = layoutOptions().glass_frost ?? "clear";
    this.backdrop = "blur";
    this.message = null;
    this.handle = cx.focus_handle();
    this.handle.focus();
    if (checking()) return;
    this.load(cx);
  }

  file() {
    return `${appHome()}/layouts/${shared("layout")}.json`;
  }

  syncState(doc) {
    const t = typeof doc.theme === "string" ? doc.theme : null;
    if (PRESETS.some((p) => p.id === t)) this.preset = t;
    this.frost = layoutOptions().glass_frost ?? frostOf(doc);
    this.backdrop = doc.window_blur ? "blur" : "gradient";
  }

  load(cx) {
    const layoutName = shared("layout");
    if (SHIPPED.includes(layoutName)) {
      this.message = `“${layoutName}” is a shipped Herdr layout and resets on start. Switch to Frosted Glass to customize blur and cards.`;
      cx.notify();
      return;
    }
    cx.spawn(async (cx) => {
      try {
        const raw = await readTextFile(this.file());
        if (raw) this.syncState(JSON.parse(raw));
      } catch {}
      cx.notify();
    });
  }

  applyLayout(cx, { presetId, frostId = this.frost, backdropMode = this.backdrop } = {}) {
    const activeTheme = settings().theme;
    const chosenPreset = presetId ?? (PRESETS.some((p) => p.id === activeTheme) ? activeTheme : this.preset);
    const layoutName = shared("layout");
    if (SHIPPED.includes(layoutName)) {
      this.message = `“${layoutName}” is a shipped layout. Switch to Frosted Glass first.`;
      cx.notify();
      return;
    }
    const p = PRESETS.find((x) => x.id === chosenPreset) ?? PRESETS[0];
    const f = FROSTS.find((x) => x.id === frostId) ?? FROSTS[1];
    cx.spawn(async (cx) => {
      try {
        if (presetId && activeTheme !== p.id) {
          run("app.theme", { name: p.id });
        }
        await syncGlassLayout({
          layoutName,
          themeKey: p.id,
          themeColors: theme(),
          frostId: f.id,
          backdropMode,
          writeThemeField: true,
        });
        if (layoutOptions().glass_frost !== f.id) {
          await setLayoutOption(layoutName, "glass_frost", f.id);
        }
        this.preset = p.id;
        this.frost = f.id;
        this.backdrop = backdropMode;
        this.message = null;
      } catch (e) {
        this.message = `Couldn't save layout: ${e}`;
      }
      cx.notify();
    });
  }

  togglePulse(cx, nextValue) {
    if (checking()) return;
    const layoutName = shared("layout");
    if (!layoutName) return;
    cx.spawn(async (cx) => {
      const ok = await setLayoutOption(layoutName, "pulse_drawer", nextValue);
      this.message = ok ? null : "Couldn't update settings.json for Pulse drawer.";
      cx.notify();
    });
  }

  key(e, cx) {
    if (e.key === "escape") {
      closeOverlay(props().overlay);
      cx.stop_propagation();
    }
  }

  render() {
    const t = theme();
    const layoutName = shared("layout");
    const isShipped = SHIPPED.includes(layoutName);
    const opts = layoutOptions();
    const hasPulse = typeof opts.pulse_drawer === "boolean";
    const pulseOn = opts.pulse_drawer === true;

    const heading = (title, note) => h_flex()
      .items_center()
      .justify_between()
      .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child(title))
      .when(Boolean(note), (el) => el.child(div().text_size(11.5).text_color(t.dim).child(note)));

    const segmented = (id, items, activeId, onPick) => h_flex()
      .id(id)
      .p(3)
      .gap(3)
      .rounded(9)
      .bg(t.raised)
      .border_1()
      .border_color(t.border)
      .children(items.map(([key, label]) => div()
        .id(`${id}-${key}`)
        .flex_1()
        .h(26)
        .flex()
        .items_center()
        .justify_center()
        .rounded(7)
        .cursor_pointer()
        .text_size(12)
        .bg(key === activeId ? t.selected : "#00000000")
        .text_color(key === activeId ? t.foreground : t.muted)
        .when(key === activeId, (el) => el.font_medium())
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => onPick(key, cx))
        .child(label)));

    const currentTheme = settings().theme;
    const activePreset = PRESETS.some((p) => p.id === currentTheme) ? currentTheme : this.preset;

    const presetCard = (p) => {
      const on = p.id === activePreset && !isShipped;
      const currentFrost = layoutOptions().glass_frost ?? this.frost;

    return v_flex()
        .id(`preset-${p.id}`)
        .flex_1()
        .min_w(0)
        .p(8)
        .gap(4)
        .rounded(9)
        .cursor_pointer()
        .bg(on ? t.selected : t.raised)
        .border_1()
        .border_color(on ? t.accent : t.border)
        .hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => this.applyLayout(cx, { presetId: p.id }))
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .children(p.swatches.map((c) => div().size(10).rounded(3).bg(c).border_1().border_color("#ffffff26"))),
        )
        .child(div().text_size(12).font_semibold().text_color(t.foreground).truncate().child(p.label))
        .child(div().text_size(10.5).text_color(t.dim).truncate().child(p.subtitle));
    };

    const currentFrost = layoutOptions().glass_frost ?? this.frost;

    return v_flex()
      .id("glass-studio")
      .track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .w_full()
      .p(18)
      .gap(12)
      .bg(t.popover)
      .text_color(t.foreground)
      .child(
        h_flex()
          .items_center()
          .justify_between()
          .child(div().text_size(15).font_semibold().child("Glass Studio"))
          .child(
            div()
              .text_size(11.5)
              .text_color(t.dim)
              .child(isShipped ? `Active: ${layoutName} (read-only)` : `Layout: ${layoutName}`),
          ),
      )
      .when(isShipped, (el) => el.child(
        h_flex()
          .p(10)
          .gap(10)
          .rounded(9)
          .items_center()
          .justify_between()
          .bg(t.raised)
          .border_1()
          .border_color(t.border)
          .child(div().flex_1().text_size(12).text_color(t.muted).child("Switch to Frosted Glass to customize live blur and glass frost."))
          .child(
            div()
              .id("switch-to-frosted")
              .px(10)
              .py(5)
              .rounded(7)
              .cursor_pointer()
              .bg(t.accent)
              .text_size(12)
              .font_medium()
              .text_color(t.accent_foreground ?? "#11111b")
              .on_click(() => {
                closeOverlay(props().overlay);
                run("layout.switch", { name: "frosted-glass" });
              })
              .child("Switch to Frosted Glass"),
          ),
      ))
      .child(
        v_flex()
          .gap(6)
          .child(heading("Theme Preset & Hybrid Combos", "12 palettes · synced with Settings → Look"))
          .children(chunk(PRESETS, 4).map((row) => h_flex().gap(7).children(row.map(presetCard)))),
      )
      .child(
        v_flex()
          .gap(5)
          .child(heading("Frost Clarity", "Card & pane translucency (synced with Settings → Look)"))
          .child(segmented("frost", FROSTS.map((f) => [f.id, f.label]), currentFrost, (id, cx) => this.applyLayout(cx, { frostId: id }))),
      )
      .child(
        v_flex()
          .gap(5)
          .child(heading("Backdrop", "macOS desktop blur or gradient"))
          .child(segmented(
            "backdrop",
            [["blur", "Desktop Blur (macOS)"], ["gradient", "Tinted Gradient"]],
            this.backdrop,
            (id, cx) => this.applyLayout(cx, { backdropMode: id }),
          )),
      )
      .when(hasPulse, (el) => el.child(
        v_flex()
          .gap(5)
          .child(heading("Agent & Git Pulse", "Floating edge drawer"))
          .child(segmented(
            "pulse",
            [["off", "Hidden (Glass only)"], ["on", "Shown (Glass + Pulse)"]],
            pulseOn ? "on" : "off",
            (id, cx) => this.togglePulse(cx, id === "on"),
          )),
      ))
      .when(Boolean(this.message) && !isShipped, (el) => el.child(div().text_size(12).text_color(t.blocked).child(this.message)));
  }
}
