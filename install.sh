#!/usr/bin/env bash
#
# install.sh — link the Frosted Glass layout, themes, and mods into Herdr.
#
#   bash install.sh              # install symlinks
#   bash install.sh --uninstall  # remove only the symlinks created from this repo
#
# Override the destination with HERDR_APP_DIR (default: ~/.config/herdr-app).
#
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HERDR_APP_DIR:-${HOME}/.config/herdr-app}"

MODE="install"
[[ "${1:-}" == "--uninstall" ]] && MODE="uninstall"

mkdir -p "${TARGET_DIR}/themes" "${TARGET_DIR}/layouts" "${TARGET_DIR}/mods"

installed=0
skipped=0
removed=0

link_item() {
    local src="$1"
    local dest="$2"
    local label="$3"

    if [[ "${MODE}" == "uninstall" ]]; then
        if [[ -L "${dest}" && "$(readlink "${dest}")" == "${src}" ]]; then
            rm "${dest}"
            echo "Removed:   ${label}"
            (( removed++ )) || true
        fi
        return
    fi

    if [[ -L "${dest}" ]]; then
        local current
        current="$(readlink "${dest}")"
        if [[ "${current}" == "${src}" ]]; then
            echo "Linked:    ${label} (already present)"
        else
            echo "SKIPPED:   ${label} — already linked to ${current}" >&2
        fi
        (( skipped++ )) || true
        return
    fi

    if [[ -e "${dest}" ]]; then
        echo "SKIPPED:   ${label} — a real file or directory already exists at ${dest}" >&2
        (( skipped++ )) || true
        return
    fi

    ln -s "${src}" "${dest}"
    echo "Installed: ${label}"
    (( installed++ )) || true
}

for src in "${REPO_DIR}/themes/"*.json; do
    name="$(basename "${src}")"
    link_item "${src}" "${TARGET_DIR}/themes/${name}" "themes/${name}"
done

for src in "${REPO_DIR}/layouts/"*.json "${REPO_DIR}/layouts/"*.svg; do
    [[ -e "${src}" ]] || continue
    name="$(basename "${src}")"
    link_item "${src}" "${TARGET_DIR}/layouts/${name}" "layouts/${name}"
done

for src in "${REPO_DIR}/mods/"*; do
    [[ -d "${src}" ]] || continue
    name="$(basename "${src}")"
    link_item "${src}" "${TARGET_DIR}/mods/${name}" "mods/${name}"
done

echo
if [[ "${MODE}" == "uninstall" ]]; then
    echo "Done — removed ${removed} link(s) from ${TARGET_DIR}"
else
    echo "Done — ${installed} installed, ${skipped} skipped, into ${TARGET_DIR}"
    echo
    echo "In Herdr, open Settings -> Look and pick \"Frosted Glass\" + any theme."
fi
