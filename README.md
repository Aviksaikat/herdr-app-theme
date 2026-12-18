# herdr-app-theme

Frosted Glass & Pastel Slabs layouts, 12 dark themes & hybrid palettes, and modular chrome/status/tab/studio mods for **Herdr** (`herdr-app`).

- **Two Synced Glass Layouts** — choose **Frosted Glass** (minimal full-frosted cards) or **Pastel Slabs** (LCARS-inspired pastel space slabs, command arm, and pill tabs — keeps Frosted Glass translucency intact). Every glass card (`top`, `sidebar`, `tabs`, `panel`, `status`), terminal `pane`, card rim border, and active focus border automatically matches whichever **Theme** you pick in **Settings -> Look** or **Glass Studio**.
- **4 Clarity Levels** — `Ultra Clear`, `Clear` (default), `Balanced`, and `Deep Glass` directly in **Settings -> Look -> Glass clarity** and **Glass Studio**.
- **4 Modular Mods** — `glass-tabs` (supports pill & frosted modes), `glass-status` (with live **Antigravity / Claude Code / Codex** usage limit gauges), `glass-studio` (interactive 12-palette switcher + backdrop toggle), and `pastel-slabs` (command arm + scrollable space slabs + crew status list + 76px folded rail).

---

## Previews

### Pastel Slabs (`layouts/pastel-slabs.json`)
![Pastel Slabs](assets/pastel-slabs.png)

### Catppuccin x Dracula (`layouts/frosted-glass.json`)
![Catppuccin x Dracula](assets/catppuccin-dracula.png)

### Tokyo Cyan
![Tokyo Cyan](assets/tokyo-cyan.png)

### Gruvbox Amber
![Gruvbox Amber](assets/gruvbox-amber.png)

### Aurora Emerald
![Aurora Emerald](assets/aurora-emerald.png)

### Catppuccin Frappe
![Catppuccin Frappe](assets/catppuccin-frappe.png)

### Dracula x Material
![Dracula x Material](assets/dracula-material.png)

### Glass Studio, Agent Usage Limits & Settings -> Look
| Glass Studio (`mod.open glass-studio`) | Agent Usage Limits (`glass-status`) | Settings -> Look |
|---|---|---|
| ![Glass Studio](assets/glass-studio.png) | ![Agent Usage Limits](assets/agent-limits.png) | ![Settings Look](assets/settings-look.png) |

---

## Included

### Themes (`themes/*.json`)
- `aurora-emerald` — Jade & mint
- `catppuccin-mocha` — Indigo & mauve
- `catppuccin-frappe` — Nordic slate & ice
- `catppuccin-macchiato` — Plum & flamingo
- `catppuccin-sapphire` — Cobalt & sky
- `catppuccin-dracula` — Midnight & mint
- `dracula` — Twilight & violet
- `dracula-material` — Obsidian & indigo
- `gruvbox-amber` — Espresso & amber
- `material-dark` — Carbon & lilac
- `tokyo-catppuccin` — Indigo & pastel blue
- `tokyo-cyan` — Marine & cyan

### Layouts (`layouts/*.json`)
- `frosted-glass` — minimalist rounded floating frosted cards (`window_blur: true`, `terminal_opacity: 0`) with translucent tab bar, folded `76px` icon rail, and bottom status gauge bar.
- `pastel-slabs` — LCARS-inspired frosted pastel command arm (`top`), colored Space & Crew slabs (`sidebar`) with a `76px` folded rail mode, pastel pill tabs (`tabs`), and segmented status bar (`status`), sharing live theme and frost clarity sync.
- Native **Settings -> Look** options on both layouts:
  - **Glass clarity**: `Ultra Clear`, `Clear`, `Balanced`, `Deep Glass`
  - **Card corners**: `8px`, `14px`, `20px`
  - **Spacing**: `Compact`, `Balanced`, `Airy`
  - **Sidebar button**: `Fold to rail` / `Hide`
  - **Space marks**: `Color` / `Letter`
  - **Helpers**: `Show` / `Folded`

### Mods (`mods/`)
- `glass-tabs` — translucent tab strip with accent-tinted active tab pills (or pastel pill tabs in `pastel-slabs`) and panel toggles.
- `glass-status` — status bar showing space machine, git branch, agent count, live **Agent Usage Limits** (`Antigravity`, `Claude Code`, `Codex` 5h/weekly quota bars + reset countdown popup, `Left`/`Used` toggle, and `app.palette` -> `Agent Usage Limits`), active theme pill (`Glass Studio` shortcut), and automatic theme/clarity layout syncing.
- `glass-studio` — interactive 4x3 palette picker, Frost Clarity selector, and Desktop Blur / Tinted Gradient toggle (`app.palette` -> `Glass Studio`).
- `pastel-slabs` — top LCARS pastel command arm (`part: "top"`), scrollable Space slabs, Crew status rows, Menu cap, and folded `76px` rail (`part: "side"`).

---

## Install

```bash
git clone https://github.com/Aviksaikat/herdr-app-theme.git ~/git_projects/github/herdr-app-theme
cd ~/git_projects/github/herdr-app-theme
bash install.sh
```

Then in Herdr open **Settings -> Look**, select **Frosted Glass** or **Pastel Slabs**, and choose any theme under **Theme**.

### Uninstall

```bash
bash install.sh --uninstall
```

Override the target Herdr directory with `HERDR_APP_DIR=/path/to/herdr-app bash install.sh`.

### GNU Stow note

Because `~/.config/herdr-app` also stores runtime sockets (`herdr-app.sock`), logs, `data/`, `telemetry/`, and Herdr's shipped assets, install with `--no-folding` if managing symlinks through GNU Stow so `~/.config/herdr-app` remains a real directory.
