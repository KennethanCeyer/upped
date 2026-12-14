#!/bin/sh
# Build and install upped onto PATH using the up compiler.
set -eu

INSTALL_DIR="${UPPED_INSTALL_DIR:-$HOME/.local/bin}"
BIN_PATH="$INSTALL_DIR/upped"
REPO_URL="${UPPED_REPO_URL:-https://github.com/KennethanCeyer/upped.git}"
REPO_REF="${UPPED_REF:-main}"
UPCOM_REPO_URL="${UPCOM_REPO_URL:-https://github.com/KennethanCeyer/upcom.git}"
UPCOM_REF="${UPCOM_REF:-main}"
UPLIFT_REPO_URL="${UPLIFT_REPO_URL:-https://github.com/KennethanCeyer/uplift.git}"
UPLIFT_REF="${UPLIFT_REF:-v0.1.0}"

if ! command -v up >/dev/null 2>&1; then
    printf 'err  up compiler not found on PATH (install from https://github.com/KennethanCeyer/up)\n' >&2
    exit 1
fi

mkdir -p "$INSTALL_DIR"

BUILD_LOG=$(mktemp "${TMPDIR:-/tmp}/upped-build.XXXXXX")
cleanup() {
    rm -f "$BUILD_LOG"
    if [ -n "${TMP_DIR:-}" ]; then rm -rf "$TMP_DIR"; fi
}
trap cleanup EXIT

TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/upped-install.XXXXXX")

if [ -f "src/main.up" ] && [ -f "upkg.toml" ] && grep -q 'name = "upped"' upkg.toml 2>/dev/null; then
    SRC_DIR="$(pwd)"
else
    if ! command -v git >/dev/null 2>&1; then
        printf 'err  git is required to fetch %s\n' "$REPO_URL" >&2
        exit 1
    fi
    if [ -d "$REPO_URL" ] && [ ! -d "$REPO_URL/.git" ]; then
        cp -R "$REPO_URL" "$TMP_DIR/upped"
    else
        git clone -q --depth 1 --branch "$REPO_REF" "$REPO_URL" "$TMP_DIR/upped"
    fi
    SRC_DIR="$TMP_DIR/upped"
fi

if [ ! -d "$SRC_DIR/../upcom/src" ]; then
    if ! command -v git >/dev/null 2>&1; then
        printf 'err  git is required to fetch %s\n' "$UPCOM_REPO_URL" >&2
        exit 1
    fi
    git clone -q --depth 1 --branch "$UPCOM_REF" "$UPCOM_REPO_URL" "$SRC_DIR/../upcom"
fi

if [ ! -d "$SRC_DIR/../uplift/src" ]; then
    if ! command -v git >/dev/null 2>&1; then
        printf 'err  git is required to fetch %s\n' "$UPLIFT_REPO_URL" >&2
        exit 1
    fi
    git clone -q --depth 1 --branch "$UPLIFT_REF" "$UPLIFT_REPO_URL" "$SRC_DIR/../uplift"
fi

if ! (cd "$SRC_DIR" && up build -O2 -o "$BIN_PATH" src/main.up >"$BUILD_LOG" 2>&1); then
    cat "$BUILD_LOG" >&2
    exit 1
fi

chmod +x "$BIN_PATH"
DISPLAY_PATH="$BIN_PATH"
case "$DISPLAY_PATH" in
    "$HOME"/*) DISPLAY_PATH="~/${DISPLAY_PATH#"$HOME"/}" ;;
esac
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
    printf '\033[1;32mok\033[0m   installed \033[1m%s\033[0m -> \033[36m%s\033[0m\n' "$("$BIN_PATH" version)" "$DISPLAY_PATH"
else
    printf 'ok   installed %s -> %s\n' "$("$BIN_PATH" version)" "$DISPLAY_PATH"
fi

case ":$PATH:" in
    *":$INSTALL_DIR:"*) ;;
    *)
        DIR_DISPLAY="$INSTALL_DIR"
        case "$DIR_DISPLAY" in
            "$HOME"/*) DIR_DISPLAY="~/${DIR_DISPLAY#"$HOME"/}" ;;
        esac
        printf 'info add %s to PATH to run upped from any directory\n' "$DIR_DISPLAY"
        ;;
esac
