# herdr-app-theme

Frosted Glass layout, 12 dark themes & hybrid palettes, and modular status/tab/studio mods for **Herdr** (`herdr-app`).

- **Auto-synced Frosted Glass** — every glass card (`sidebar`, `tabs`, `panel`, `status`), terminal `pane`, card rim border, and active focus border automatically matches whichever **Theme** you pick in **Settings -> Look** or **Glass Studio**.
- **4 Clarity Levels** — `Ultra Clear`, `Clear` (default), `Balanced`, and `Deep Glass` directly in **Settings -> Look -> Glass clarity** and **Glass Studio**.
- **3 Modular Mods** — `glass-tabs`, `glass-status` (with live **Antigravity / Claude Code / Codex** usage limit gauges), and `glass-studio` (interactive 12-palette switcher + backdrop toggle).

---

## Previews

### Catppuccin x Dracula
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

### Layout (`layouts/frosted-glass.json`)
- macOS desktop blur (`window_blur: true`) with rounded floating cards and panes (`terminal_opacity: 0` so rounded pane borders stay clean).
- Native **Settings -> Look** options:
  - **Glass clarity**: `Ultra Clear`, `Clear`, `Balanced`, `Deep Glass`
  - **Card corners**: `8px`, `14px`, `20px`
  - **Spacing**: `Compact`, `Balanced`, `Airy`
  - **Sidebar button**: `Fold to rail` / `Hide`
  - **Space marks**: `Color` / `Letter`
  - **Helpers**: `Show` / `Folded`

### Mods (`mods/`)
- `glass-tabs` — translucent tab strip with accent-tinted active tab pills and panel toggles.
- `glass-status` — status bar showing space machine, git branch, agent count, live **Agent Usage Limits** (`Antigravity`, `Claude Code`, `Codex` 5h/weekly quota bars + reset countdown popup, `Left`/`Used` toggle, and `app.palette` -> `Agent Usage Limits`), active theme pill (`Glass Studio` shortcut), and automatic theme/clarity layout syncing.
- `glass-studio` — interactive 4x3 palette picker, Frost Clarity selector, and Desktop Blur / Tinted Gradient toggle (`app.palette` -> `Glass Studio`).

---

## Install

```bash
git clone https://github.com/Aviksaikat/herdr-app-theme.git ~/git_projects/github/herdr-app-theme
cd ~/git_projects/github/herdr-app-theme
bash install.sh
```

Then in Herdr open **Settings -> Look**, select **Frosted Glass**, and choose any theme under **Theme**.

### Uninstall

```bash
bash install.sh --uninstall
```

Override the target Herdr directory with `HERDR_APP_DIR=/path/to/herdr-app bash install.sh`.

### GNU Stow note

Because `~/.config/herdr-app` also stores runtime sockets (`herdr-app.sock`), logs, `data/`, `telemetry/`, and Herdr's shipped assets, install with `--no-folding` if managing symlinks through GNU Stow so `~/.config/herdr-app` remains a real directory.
