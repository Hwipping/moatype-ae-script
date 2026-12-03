#!/usr/bin/env bash
set -euo pipefail

BUNDLE_ID="com.moatype.panel"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
CEP_DIR="${HOME}/Library/Application Support/Adobe/CEP/extensions"
TARGET="${CEP_DIR}/${BUNDLE_ID}"
CSXS_VERSIONS=("11" "12" "13")

usage() {
  echo "Usage: $0 {link|unlink|status}"
}

cmd_link() {
  local v
  for v in "${CSXS_VERSIONS[@]}"; do
    defaults write "com.adobe.CSXS.${v}" PlayerDebugMode 1
  done
  mkdir -p "${CEP_DIR}"

  if [ -L "${TARGET}" ]; then
    rm -f "${TARGET}"
  elif [ -e "${TARGET}" ]; then
    echo "Error: ${TARGET} already exists and is not a symlink. Remove or rename it first." >&2
    exit 1
  fi

  ln -s "${REPO_DIR}" "${TARGET}"
  echo "Linked CEP extension:"
  echo "  ${TARGET} -> ${REPO_DIR}"
  echo "Enabled PlayerDebugMode=1 for CSXS 11, 12, 13 (AE 2023-2027+)."
  echo ""
  echo "Next steps:"
  echo "  1. Restart After Effects."
  echo "  2. Open Window > Extensions > MoaType."
  echo "  3. After editing client/ or host/ files, click ⟳ in the panel or press Cmd+Shift+R."
  echo "  4. Chrome DevTools debugging: http://localhost:8092"
}

cmd_unlink() {
  if [ -L "${TARGET}" ]; then
    rm -f "${TARGET}"
    echo "Removed symlink: ${TARGET}"
  elif [ -e "${TARGET}" ]; then
    echo "Refusing to remove non-symlink path: ${TARGET}" >&2
    exit 1
  else
    echo "No symlink found at: ${TARGET}"
  fi
}

cmd_status() {
  local v val
  echo "PlayerDebugMode:"
  for v in "${CSXS_VERSIONS[@]}"; do
    val="$(defaults read "com.adobe.CSXS.${v}" PlayerDebugMode 2>/dev/null || echo "unset")"
    echo "  com.adobe.CSXS.${v}: ${val}"
  done
  echo "Extension target:"
  if [ -L "${TARGET}" ]; then
    echo "  ${TARGET} -> $(readlink "${TARGET}")"
  elif [ -e "${TARGET}" ]; then
    echo "  ${TARGET} (non-symlink exists)"
  else
    echo "  ${TARGET} (not linked)"
  fi
}

case "${1:-}" in
  link) cmd_link ;;
  unlink) cmd_unlink ;;
  status) cmd_status ;;
  *) usage; exit 1 ;;
esac
