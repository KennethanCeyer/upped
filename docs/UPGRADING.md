# Upgrading & Automatic Update Checks (`upped`)

`upped` provides a dedicated `upped upgrade` command (also available inside `upped shell`) and a non-intrusive, cached background update check.

<p align="center">
  <img src="./assets/upgrade-demo.svg" width="820" alt="upped auto-update notice and upgrade demo" />
</p>

## Quick Commands

```bash
# Check if a newer release is available
upped upgrade --check

# Preview resolved release URL and install path
upped upgrade --dry-run

# Upgrade in place (prebuilt archive + SHA256 verification + atomic swap)
upped upgrade

# Install or switch to a specific version
upped upgrade --version 0.2.0

# Build from source using standalone `up v0.5.11` (`up build`, automatically fetches sibling `upcom` and `uplift`)
upped upgrade --from-source

# Machine-readable JSON output
upped upgrade --check --json
```

## How Automatic Update Checks Work

`upped` caches release checks in `~/.config/upped/update-check.json` (24-hour TTL):

- **Zero latency**: fresh checks require zero network requests; stale caches refresh asynchronously in the background.
- **Safe for MCP, JSON, and CI**: notices are printed only to `stderr` on interactive TTYs and are automatically suppressed for `upped mcp`, `upped upgrade`, `upped version`, `upped help`, `--json`, non-TTY pipes, and CI environments (`CI`, `GITHUB_ACTIONS`).

## Environment Variables

| Variable | Description |
| --- | --- |
| `UPPED_NO_UPDATE_CHECK=1` | Disable automatic update notifications for `upped`. |
| `UP_NO_UPDATE_CHECK=1` | Disable automatic update notifications across all UP CLI tools (`upped`, `upcom`, `termrec`). |
| `UPPED_UPDATE_CHECK_TTL_SECS` | Override cache TTL in seconds (default: `86400` = 24 hours). |
| `UPPED_INSTALL_DIR` | Override binary install directory (default: `~/.local/bin`). |
| `UPPED_VERSION` | Pin a release version when running `install.sh`. |

## Installer Script (`install.sh`)

`install.sh` downloads a SHA256-verified prebuilt release archive first and falls back automatically to compiling from source (`--from-source`):

```bash
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | sh
```
