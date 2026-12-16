#!/bin/sh
# Install upped onto PATH (prebuilt GitHub Release first with SHA256 verification, or --from-source via `up build`).
set -eu

REPO="${UPPED_REPO:-KennethanCeyer/upped}"
INSTALL_DIR="${UPPED_INSTALL_DIR:-$HOME/.local/bin}"
BIN_PATH="$INSTALL_DIR/upped"
VERSION="${UPPED_VERSION:-latest}"
REPO_URL="${UPPED_REPO_URL:-https://github.com/$REPO.git}"
REPO_REF="${UPPED_REF:-main}"
UPCOM_REPO_URL="${UPCOM_REPO_URL:-https://github.com/KennethanCeyer/upcom.git}"
UPCOM_REF="${UPCOM_REF:-main}"
UPLIFT_REPO_URL="${UPLIFT_REPO_URL:-https://github.com/KennethanCeyer/uplift.git}"
UPLIFT_REF="${UPLIFT_REF:-v0.1.0}"
FROM_SOURCE=0

for arg in "$@"; do
    case "$arg" in
        --from-source) FROM_SOURCE=1 ;;
        --version=*) VERSION="${arg#--version=}" ;;
    esac
done

fetch_file() {
    url="$1"
    dest="$2"
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL "$url" -o "$dest"
    elif command -v wget >/dev/null 2>&1; then
        wget -qO "$dest" "$url"
    else
        return 1
    fi
}

fetch_text() {
    url="$1"
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL -H 'Accept: application/vnd.github+json' -H 'User-Agent: upped-install' "$url"
    elif command -v wget >/dev/null 2>&1; then
        wget -qO- --header='Accept: application/vnd.github+json' --header='User-Agent: upped-install' "$url"
    else
        return 1
    fi
}

resolve_latest_tag() {
    api_url="https://api.github.com/repos/$REPO/releases?per_page=30"
    fetch_text "$api_url" 2>/dev/null \
        | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\(v[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)".*/\1/p' \
        | head -n 1 || true
}

OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)
case "$OS" in
    linux) OS="linux" ;;
    darwin) OS="darwin" ;;
    *) OS="" ;;
esac
case "$ARCH" in
    x86_64|amd64) ARCH="x86_64" ;;
    aarch64|arm64)
        if [ "$OS" = "darwin" ]; then ARCH="arm64"; else ARCH="aarch64"; fi
        ;;
    *) ARCH="" ;;
esac

mkdir -p "$INSTALL_DIR"
TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/upped-install.XXXXXX")
BUILD_LOG="$TMP_DIR/build.log"
cleanup() {
    rm -rf "$TMP_DIR"
}
trap cleanup EXIT

INSTALLED=0
if [ "$FROM_SOURCE" -eq 0 ] && [ -n "$OS" ] && [ -n "$ARCH" ]; then
    if [ "$VERSION" = "latest" ]; then
        TAG=$(resolve_latest_tag)
    else
        case "$VERSION" in
            v*) TAG="$VERSION" ;;
            *) TAG="v$VERSION" ;;
        esac
    fi
    if [ -n "${TAG:-}" ]; then
        ARCHIVE="upped-${TAG}-${OS}-${ARCH}.tar.gz"
        BASE_URL="https://github.com/$REPO/releases/download/$TAG"
        if fetch_file "$BASE_URL/$ARCHIVE" "$TMP_DIR/$ARCHIVE" 2>/dev/null; then
            if fetch_file "$BASE_URL/SHA256SUMS.txt" "$TMP_DIR/SHA256SUMS.txt" 2>/dev/null; then
                EXPECTED=$(awk -v f="$ARCHIVE" '$2 == f || $2 == ("*" f) { print $1; exit }' "$TMP_DIR/SHA256SUMS.txt")
                if [ -n "$EXPECTED" ]; then
                    if command -v sha256sum >/dev/null 2>&1; then
                        ACTUAL=$(sha256sum "$TMP_DIR/$ARCHIVE" | awk '{print $1}')
                    elif command -v shasum >/dev/null 2>&1; then
                        ACTUAL=$(shasum -a 256 "$TMP_DIR/$ARCHIVE" | awk '{print $1}')
                    else
                        ACTUAL=""
                    fi
                    if [ -n "$ACTUAL" ] && [ "$ACTUAL" != "$EXPECTED" ]; then
                        printf 'err  checksum mismatch for %s\n' "$ARCHIVE" >&2
                        exit 1
                    fi
                fi
            fi
            mkdir -p "$TMP_DIR/extract"
            if tar -xzf "$TMP_DIR/$ARCHIVE" -C "$TMP_DIR/extract" 2>/dev/null; then
                FOUND_BIN=""
                if [ -f "$TMP_DIR/extract/upped" ]; then
                    FOUND_BIN="$TMP_DIR/extract/upped"
                elif [ -f "$TMP_DIR/extract/bin/upped" ]; then
                    FOUND_BIN="$TMP_DIR/extract/bin/upped"
                fi
                if [ -n "$FOUND_BIN" ]; then
                    cp -f "$FOUND_BIN" "$BIN_PATH.new.$$"
                    chmod +x "$BIN_PATH.new.$$"
                    mv -f "$BIN_PATH.new.$$" "$BIN_PATH"
                    INSTALLED=1
                fi
            fi
        fi
    fi
fi

if [ "$INSTALLED" -eq 0 ]; then
    if ! command -v up >/dev/null 2>&1; then
        printf 'err  no prebuilt binary available for %s-%s and `up` compiler not found on PATH\n' "${OS:-unknown}" "${ARCH:-unknown}" >&2
        printf '     install `up` from https://github.com/KennethanCeyer/up or retry with a supported release\n' >&2
        exit 1
    fi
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
fi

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
