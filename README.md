# herdr-app-theme

Frosted Glass layout, 12 dark themes & hybrid palettes, and modular status/tab/studio mods for **Herdr** (`herdr-app`).

- **Auto-synced Frosted Glass** — every glass card (`sidebar`, `tabs`, `panel`, `status`), terminal `pane`, card rim border, and active focus border automatically matches whichever **Theme** you pick in **Settings -> Look** or **Glass Studio**.
- **4 Clarity Levels** — `Ultra Clear`, `Clear` (default), `Balanced`, and `Deep Glass` directly in **Settings -> Look -> Glass clarity** and **Glass Studio**.
- **4 Modular Mods** — `glass-tabs`, `glass-status`, `glass-studio` (interactive 12-palette switcher + backdrop toggle), and `agent-pulse` (floating right-edge drawer or standalone monitor window).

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

### Glass Studio & Settings -> Look
| Glass Studio (`mod.open glass-studio`) | Settings -> Look |
|---|---|
| ![Glass Studio](assets/glass-studio.png) | ![Settings Look](assets/settings-look.png) |

---

## Included

### Themes (`themes/*.json`)
- `aurora-emerald` — Jade & mint
- `catppuccin-mocha` — Indigo & mauve
- `catppuccin-frappe` — Nordic slate & ice
- `catppuccin-macchiato` — Plum & flamingo
- `catppuccin-sapphire` — Cobalt & sky
- `catppuccin-dracula` — Berry & neon pink
- `dracula` — Twilight & violet
- `dracula-material` — Aubergine & orchid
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
  - **Agent Pulse drawer**: `Off` / `On`
  - **Sidebar button**: `Fold to rail` / `Hide`
  - **Space marks**: `Color` / `Letter`
  - **Helpers**: `Show` / `Folded`

### Mods (`mods/`)
- `glass-tabs` — translucent tab strip with accent-tinted active tab pills and panel toggles.
- `glass-status` — status bar showing space machine/git branch/agents, `Pulse` toggle, active theme pill (`Glass Studio` shortcut), and automatic theme/clarity layout syncing.
- `glass-studio` — interactive 4x3 palette picker, Frost Clarity selector, Desktop Blur / Tinted Gradient toggle, and Agent Pulse drawer switch (`app.palette` -> `Glass Studio`).
- `agent-pulse` — floating edge `peek` drawer and pop-out monitor for space status, running agents, and git info.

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
