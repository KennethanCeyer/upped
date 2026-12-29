<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="72" alt="upped icon" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="72" alt="upped icon" />
</p>

<h1 align="center">upped</h1>

<p align="center">
  Sync skills, MCP servers, and prompt memory across machines and AI coding agents from one portable kit, with built-in <a href="https://github.com/KennethanCeyer/upcom">upcom</a> agent communication.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/upped/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/upped/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="https://github.com/KennethanCeyer/upped/releases"><img src="https://img.shields.io/github/v/release/KennethanCeyer/upped?style=flat&label=release&labelColor=222222&color=555555" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/upped?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://upped.uplang.dev"><img src="https://img.shields.io/badge/docs-upped.uplang.dev-555555?style=flat&labelColor=222222" alt="Docs" /></a>
</p>

![upped demo](./docs/assets/demo_dark.svg#gh-dark-mode-only)
![upped demo](./docs/assets/demo_light.svg#gh-light-mode-only)

`upped` collects your skills, MCP server configs, and personal prompt memory across Claude Code, Gemini CLI, Codex CLI, Cursor, GitHub Copilot, and OpenCode into `~/.upped`, backs them up to a private GitHub repository, and restores them on any new machine in one command.

## Install

Install the prebuilt release binary (SHA-256 verified, with automatic source fallback if your platform has no prebuilt archive):

```bash
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | sh
```

Initialize `~/.upped` from your installed agents and attach the `upped` plugin and local MCP server:

```bash
upped init
upped plug
```

<details>
<summary>Other install options (wget, pin version, self-upgrade, build from source)</summary>

With `wget`, a pinned git ref/tag, or self-upgrade (see [`docs/UPGRADING.md`](./docs/UPGRADING.md)):

```bash
wget -qO- https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | sh
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | UPPED_REF=main sh
upped upgrade
```

Build manually from source with standalone [`up v0.5.14`](https://uplang.dev) (no external C/Zig compiler required; pinned in `upkg.toml` via `[toolchain] up = "0.5.14"`) alongside [`upcom`](https://github.com/KennethanCeyer/upcom) and [`uplift`](https://github.com/KennethanCeyer/uplift):

```bash
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/up/v0.5.14/install.sh | UP_VERSION=0.5.14 sh
git clone https://github.com/KennethanCeyer/upped.git
git clone --depth 1 https://github.com/KennethanCeyer/upcom.git
git clone --depth 1 https://github.com/KennethanCeyer/uplift.git
cd upped
up build -O2 -o ~/.local/bin/upped src/main.up
```

Enable shell completions (`bash`, `zsh`, `fish`, or `pwsh`):

```bash
upped completion zsh > ~/.zsh/completions/_upped
```

</details>

## Quick Start

### Sync and Restore Across Machines

Back up your kit to a private GitHub repository and restore it on another computer:

```bash
upped sync                     # push ~/.upped to a private repo (redacts secrets to ${VAR})
upped pull yourname/upped-kit  # restore skills, MCP servers, and memory on a new machine
upped learn                    # capture newly learned skills or rules and sync automatically
upped get owner/repo           # install a public community extension pack
```

Restrict host-specific skills or MCP servers so they only activate on matching machines:

```bash
upped host set skill gpu-profiler build-vm
upped host set mcp desktop-chrome "!build-vm"
```

### Route Prompts, Memory, and Diagnostics

Route prompts across multiple agents by priority and token budget, manage shared prompt memory, and audit your setup:

```bash
upped route set claude --priority 1 --budget 500000 --mode auto
upped route set codex  --priority 2 --budget 500000 --mode sandbox
upped run "fix failing tests in src/" --auto

upped mem add "Always run tests and lint before committing" --tag workflow
upped doctor --fix             # check health and repair broken configs or exposed secrets
upped tune --apply             # defer excess MCP servers and deduplicate memory
```

### Built-In Agent Comms and Encrypted Cert Transfer

`upped` bundles [`upcom`](https://github.com/KennethanCeyer/upcom) so agents and machines can exchange encrypted messages, files, clipboard items, and private certificates directly without committing keys to Git:

```bash
# Same-machine zero-port Unix IPC or cross-machine E2EE group
upped comm host --local --name claude-auth
upped comm join --name gemini-web

# Transfer certificates over E2EE with TTL, passphrase, and optional TOTP 2FA
upped cert share prod-client --pass "one-time-secret" --ttl 300 --max-uses 1
upped cert recv <JOIN_CODE> --name dev-laptop --pass "one-time-secret" --out ~/.certs/
```

## Security and Privacy

- **Automatic secret parameterization:** Sensitive MCP `env` and `headers` values are replaced with `${VAR}` placeholders during `init`, `scan`, `learn`, and `get`.
- **Private-first sync & public audit guard:** `upped sync` defaults to private repositories; publishing publicly requires passing `upped audit --public` first.
- **Review autonomous runs:** Flags like `--auto` and `--yolo` forward permissive approval modes to third-party CLIs. Preview with `--dry-run`, inspect community packs before `upped get`, and prefer `--safe` or `--sandbox` on unfamiliar repositories.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Command Reference](./docs/COMMANDS.md) | Complete CLI and interactive shell reference |
| [Agent Integration Guide](./docs/AGENTS.md) | Supported agent paths, execution modes, and all 31 MCP tools |
| [Certificate Transfer & Security](./docs/CERTS.md) | `upped cert` E2EE sharing, IP/peer access rules, revocation, and audit logs |
| [Optional 2FA & Recovery](./docs/SECURITY_2FA.md) | RFC 6238 TOTP protection and single-use recovery codes |
| [Extension Packs](./docs/EXTENSIONS.md) | Authoring and publishing shareable `upped` packs |
| [Upgrading & Auto-Update](./docs/UPGRADING.md) | `upped upgrade`, SHA-256 verification, and update-check flags |

## License

Released under the [Apache License 2.0](./LICENSE).
