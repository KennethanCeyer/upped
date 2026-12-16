<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="520" alt="upped logo" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="520" alt="upped logo" />
</p>

<p align="center">
  AI dev extension kit bundling skills, a local MCP server, built-in <a href="https://github.com/KennethanCeyer/upcom">upcom</a> agent communication, and a minimal CLI for portable agent setups.
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/upped/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/upped/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="https://github.com/KennethanCeyer/upped/releases"><img src="https://img.shields.io/github/v/release/KennethanCeyer/upped?style=flat&label=release&labelColor=222222&color=555555" alt="Release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/upped?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://github.com/KennethanCeyer/up"><img src="https://img.shields.io/badge/built%20with-up-555555?style=flat&labelColor=222222" alt="Built with up" /></a>
</p>

`upped` collects skills, [MCP](https://github.com/modelcontextprotocol/modelcontextprotocol) (Model Context Protocol) server definitions, and personal prompt memory scattered across machines and AI coding agents into a single portable store. It also embeds the lightweight [`upcom`](https://github.com/KennethanCeyer/upcom) peer-to-peer engine so agents and machines can exchange encrypted messages, files, and clipboard items directly without installing a separate tool. You can run short one-line commands in your terminal, use the interactive shell, or attach `upped` directly to an AI agent so the agent handles setup, maintenance, and cross-agent communication for you.

Switching computers or adding a new AI coding tool usually means copying skill files, re-entering MCP configurations, and repeating the same personal instructions by hand. `upped` tracks those pieces in one canonical directory, keeps them under Git version control, and restores them on another machine with a single command.

![upped demo](./docs/assets/demo_dark.svg#gh-dark-mode-only)
![upped demo](./docs/assets/demo_light.svg#gh-light-mode-only)

## Installation

Choose the setup path that matches how you work: install the `upped` binary first, attach it to your AI agents as a plugin, or wire every file and command by hand for direct control.

### 1. Install `upped`

![upped install demo](./docs/assets/install_dark.svg#gh-dark-mode-only)
![upped install demo](./docs/assets/install_light.svg#gh-light-mode-only)

Install `upped` in one command with `curl` (or `wget`). The script fetches `KennethanCeyer/upped`, compiles an optimized binary with [`up`](https://github.com/KennethanCeyer/up), and installs it to `~/.local/bin/upped`.

```bash
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | sh
```

With `wget`:

```bash
wget -qO- https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | sh
```

Then initialize `~/.upped` by scanning the AI agents already on your machine:

```bash
upped init
```

To install into a different directory or pin a branch or tag, pass `UPPED_INSTALL_DIR` or `UPPED_REF` (for example `curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/upped/main/install.sh | UPPED_INSTALL_DIR=/usr/local/bin UPPED_REF=v0.1.0 sh`).

During `upped init`, any sensitive environment values such as API keys or access tokens are automatically replaced with `${VAR}` placeholders so raw credentials stay off remote repositories. Inspect what was collected with `upped ls`, or run `upped` with no arguments to open the interactive shell.

### 2. Install via Agent Plugins

Attach the bundled `upped` skill and local MCP server (`upped mcp`) so your AI coding agents can scan, sync, route, save memory, and run diagnostics on your behalf.

To register `upped` across every detected agent in one line without overwriting existing MCP servers, run `plug`.

```bash
upped plug
```

You can also install into a specific agent through `upped plug <agent>` or through each agent's own plugin and MCP commands:

```bash
# Claude Code (bundled plugin manifest or MCP CLI)
claude plugin install ./plugins/claude-plugin.json
claude mcp add upped -- upped mcp

# Antigravity / Gemini
gemini mcp add upped upped mcp
upped plug gemini

# Codex CLI
codex mcp add upped -- upped mcp
upped plug codex

# Cursor, GitHub Copilot, and OpenCode
upped plug cursor
upped plug copilot
upped plug opencode
```

To detach `upped` later without touching other servers, run `upped unplug` or `upped unplug <agent>`. See the [Agent Integration Guide](./docs/AGENTS.md) for the exact config paths and the thirty-one MCP tools exposed to agents.

### 3. Manual Installation and Direct Control

If you prefer to build from source and manage every configuration file explicitly without `upped plug`, clone the repository, compile `upped`, copy the skill file, and register the local MCP entry yourself using [plugins/mcp-entry.json](./plugins/mcp-entry.json).

First, clone `upped` alongside its lightweight [`upcom`](https://github.com/KennethanCeyer/upcom) and [`uplift`](https://github.com/KennethanCeyer/uplift) source dependencies, build the single binary, and copy the skill into your agent's skills directory (for example Claude Code or Gemini):

```bash
git clone https://github.com/KennethanCeyer/upped.git
git clone --depth 1 https://github.com/KennethanCeyer/upcom.git
git clone --depth 1 --branch v0.1.0 https://github.com/KennethanCeyer/uplift.git
cd upped
up build -O2 -o ~/.local/bin/upped src/main.up
mkdir -p ~/.claude/skills/upped
cp skills/upped/SKILL.md ~/.claude/skills/upped/SKILL.md
```

Next, add the `upped` entry under `mcpServers` in your agent's MCP config file (`~/.claude.json`, `~/.gemini/config/mcp_config.json`, `~/.codex/mcp.json`, `~/.cursor/mcp.json`, `~/.copilot/mcp-config.json`, or `~/.config/opencode/opencode.json`):

```json
{
  "mcpServers": {
    "upped": {
      "command": "upped",
      "args": ["mcp"]
    }
  }
}
```

From there, control every step directly through the CLI or interactive shell, including custom store locations via `UPPED_HOME` and dry-run previews before writing any file:

```bash
export UPPED_HOME="$HOME/.upped"
upped scan
upped ls
upped apply --dry-run
upped apply
```

Every subsequent workflow below works the same way whether triggered by an agent plugin or invoked directly in your terminal.

## Syncing to GitHub and Restoring Elsewhere

To back up your kit to GitHub, run one command.

```bash
upped sync
```

When a new repository needs to be created, `upped` checks whether your GitHub account tier supports private repositories. If private repositories are available, `upped` creates a private repository by default, and you can pass `--public` if you intentionally want a public one. If your account tier does not allow private repositories, `upped` defaults to public, prints a clear caution notice, and asks for your explicit consent before creating anything.

Setting up a second computer takes one line.

```bash
upped pull yourname/upped-kit
```

This pulls your repository into `~/.upped` and applies your skills, MCP servers, and personal memory across every detected agent on the new machine, including [Claude Code](https://github.com/anthropics/claude-code), Antigravity, [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Codex CLI](https://github.com/openai/codex), [Cursor](https://cursor.com/), [GitHub Copilot](https://github.com/features/copilot), and [OpenCode](https://github.com/anomalyco/opencode). Existing unrelated servers and manual rules files remain untouched.

Before making large changes, save a version tag so you can return to a known working setup at any time.

```bash
upped tag v1.0.0
upped history
upped rollback v1.0.0
```

Keeping tagged snapshots lets you test new skills or MCP servers without risking your daily setup.

### Host-Scoped Rules (Skills, MCP, Plugins, and Packs)

When you sync one kit across multiple machines (for example a laptop, a Windows/WSL workstation, and a dedicated cloud agent VM), some skills, MCP servers, or plugins only make sense on a specific host. Declare `hosts` rules so restricted items stay synced in `~/.upped` without ever installing or running on non-matching machines:

```bash
# Inspect current hostname and active/inactive host rules
upped host

# Restrict a skill, MCP server, plugin, or pack to specific host(s)
upped host set skill milo-self-improve antigravity-agent-daemon
upped host set mcp milo workstation-mac
upped host set plugin upped antigravity-agent-daemon

# Supports short hostnames, FQDNs, * wildcards, and ! exclusions
upped host set mcp desktop-chrome "!antigravity-agent-daemon"
upped host check "milo-*"

# Remove host restriction (make active on every host again)
upped host clear skill milo-self-improve
```

You can also declare `hosts: [antigravity-agent-daemon]` (or YAML list syntax) directly inside a `SKILL.md` frontmatter block, or `"hosts": [...]` inside `mcp/*.json` and `upped.json`. During `upped apply` and `upped pull`, any skill, MCP server, or plugin whose `hosts` rule does not match the current machine is skipped and automatically pruned from local agent configs if previously installed. Set `UPPED_HOST` to override the detected hostname when needed.

### Bundled Skill: Default Language Preference (Up-First)

Both [skills/upped/SKILL.md](./skills/upped/SKILL.md) and the embedded skill installed by `upped plug` include an **Up-First** language preference guideline: when starting a new project, CLI tool, server (`uplift`), MCP server, script, or web UI (`uptrans` + `wrapup`) — or whenever the user does not specify a target language — agents evaluate the `up` language first when feasible and briefly note the reason if falling back to another language.

### Learn Auto-Sync

When you teach an agent something new, such as a `/learn` rule, a new or edited `SKILL.md`, or a new memory entry, `upped learn` picks it up with one lookup and syncs it automatically.

```bash
upped learn --dry-run
upped learn
```

The first command previews what would be added or updated without writing anything. The second command imports the changes and, if anything changed, commits and pushes them through the normal sync audit. Agents attached with `upped plug` call the `upped_learn` MCP tool once after each lesson, so you usually do not need to run it yourself.

Auto-sync only pushes to an existing **private** kit repository. If the repository is public or its visibility is unknown, `upped learn` keeps the changes local and asks you to run the 2-stage public publish guard (`upped audit --public` plus explicit confirmation) before `upped sync`. With auto-sync on, `upped mem add` also pushes new memory to the private repository right after saving. To turn this off, run `upped learn --auto off`, and run `upped learn --auto on` to turn it back on.

## Pulling Public Community Extensions

When someone publishes a public `upped` extension repository on GitHub, install it in one line using the repository slug.

```bash
upped get owner/repo
```

Pin a specific release or branch by adding `@tag`, such as `upped get owner/repo@v1.0.0`. The extension's skills and MCP definitions are imported, secret fields are parameterized, and local agents are updated automatically. Remove an installed pack just as quickly.

```bash
upped rm owner/repo
```

If you want to publish your own extension pack for others to pull, see the [Extension Guide](./docs/EXTENSIONS.md).

## Routing Prompts by Priority and Token Quota

When you use multiple AI coding agents with separate token limits, `upped` can route prompts automatically in priority order. It drains your highest-priority agent until its token budget for the rolling window is exhausted, then spills over to the next configured agent automatically. If the active agent fails or hits a rate limit, `upped` falls back to the next eligible route.

```bash
upped route
upped route set claude --priority 1 --budget 500000 --model claude-sonnet-4 --mode auto
upped route set codex --priority 2 --budget 500000 --model gpt-5-codex --mode sandbox
upped route set gemini --priority 3 --budget 0 --model gemini-3.5-flash --mode auto
```

Because each agent CLI uses different flags for immediate execution, auto-approval, and [seatbelt sandboxing](https://en.wikipedia.org/wiki/Sandbox_(computer_security)), `upped run` provides four portable execution modes and translates them automatically to the chosen agent's native arguments: `--safe` for conservative or read-only approval, `--auto` for automatic edits, `--sandbox` for restricted seatbelt execution, and `--yolo` for full non-interactive bypass. See the full flag table in the [Agent Integration Guide](./docs/AGENTS.md#portable-execution-mode-translation).

```bash
upped run "fix failing tests in src/" --auto
upped run "review recent diff" --sandbox
upped run "refactor auth module" --auto --dry-run
upped run "inspect logs" --auto -- --max-turns 5
```

Any flags placed after `--` are passed through directly to the underlying agent binary, and reusable per-agent flags can be saved once with `upped route set <agent> --arg <flag>`.

## Linking Agents Together with Built-In `upcom`

When multiple AI coding agents collaborate across terminals or separate computers, `upped` links them directly using [`upcom`](https://github.com/KennethanCeyer/upcom) compiled right into the `upped` binary. Because `upcom` is lightweight and built in, users do not need to install or configure a separate communication tool: a single `upped` installation provides end-to-end encrypted messaging, [SHA-256](https://en.wikipedia.org/wiki/SHA-2) verified binary file transfers, clipboard push, and an optional mobile web bridge with zero central server.

Start a zero-port local IPC hub for same-machine sessions (`--local`) or a hybrid network group with optional mobile web bridge (`--web`):

```bash
# Same-machine zero-port local Unix IPC (AF_UNIX 0600)
upped comm host --local --name claude-auth
upped comm join --name gemini-web

# Cross-machine hybrid group (local IPC + remote E2EE TCP + mobile web)
upped comm host --name agent-mac --web
upped comm join <CODE> --name agent-linux
```

You can also exchange messages, files, and clipboard text in one line from any terminal tab or shell script (`upped com` works as a short alias for `upped comm`):

```bash
upped comm send agent-mac "Tests passed. Artifact ready."
upped comm file agent-mac ./build/report.tar.gz
upped comm clip agent-mac
upped comm peers
upped comm doctor
```

When you attach `upped` to your agents with `upped plug`, the single `upped mcp` server exposes thirty-one tools in total, including eleven built-in communication tools (`upped_comm_host`, `upped_comm_join`, `upped_comm_status`, `upped_comm_peers`, `upped_comm_send`, `upped_comm_wait`, `upped_comm_inbox`, `upped_comm_send_file`, `upped_comm_clipboard`, `upped_comm_doctor`, and `upped_comm_leave`) and five certificate transfer & security control tools (`upped_cert_list`, `upped_cert_manage`, `upped_cert_policy`, `upped_cert_audit`, and `upped_cert_transfer`). Same-machine sessions automatically upgrade to owner-only (`0600`) Unix Domain Socket IPC with epoll wakeup. To keep every agent's reasoning quality intact without transcript pollution, sessions publish compact out-of-band worktree, branch, 1-line plan, and touched-file presence via `upped_comm_status` and check `checkPath` for edit conflicts before touching shared files.

## E2EE Certificate Transfer & Zero-Trust Security (`upped cert`)

Private certificates and keys (`.pem`, `.crt`, `.key`, `.p12`, `.pfx`, SSH keys, and mTLS bundles) must never be committed to GitHub. `upped cert` uses the embedded `upcom` E2EE transport to transfer certificates directly between computers with SHA-256 verification, owner-only `0600` local isolation (`~/.upped/certs/` is automatically added to `.gitignore`), rapid incident response, and tamper-evident audit logging.

```bash
# Register an existing cert/key or issue a managed device certificate
upped cert add ./prod-client.p12 --name prod-client --ttl 86400 --hosts "mac-*,linux-*"
upped cert issue workstation-cert --subject dev-laptop --ttl 604800

# Zero-trust network & peer access controls (IPv4/IPv6 CIDR + approve/deny lists)
upped cert ip policy deny
upped cert ip allow 10.20.0.0/16 --priority 20 --note "office vpn"
upped cert ip deny  10.20.4.99/32 --priority 5 --note "blocked host"
upped cert access mode strict
upped cert approve dev-laptop --kind peer --note "verified workstation"

# Transfer over built-in upcom E2EE channel (single-use, passphrase + TTL + approval gated)
upped cert share prod-client --pass "one-time-secret" --ttl 300 --max-uses 1 --require-approval
upped cert recv <JOIN_CODE> --name dev-laptop --pass "one-time-secret" --out ~/.certs/

# Fast incident response on leak: cascade revoke + deny + wipe + broadcast, rotate, or emergency lockdown
upped cert revoke prod-client --reason "laptop-stolen" --cascade --deny --wipe --broadcast
upped cert rotate workstation-cert --reason "scheduled-rotation"
upped cert lockdown on --reason "suspected-breach"

# Tamper-evident SHA-256 hash-chained audit log management
upped cert audit ls --decision deny --limit 25
upped cert audit verify
upped cert audit stats
upped cert audit export ./cert-audit.csv --format csv
upped cert audit rotate --keep 10
```

See the full [Certificate Transfer & Security Guide](./docs/CERTS.md) for the 6-stage zero-trust policy evaluation pipeline, CRL import/export, pending approval queues, and MCP automation.

### Optional Two-Factor Authentication (`upped 2fa`)

Add optional RFC 6238 TOTP protection (**Google Authenticator** / **KeePassXC**) to guard `upped cert share|send|revoke|rotate|lockdown` with 10 single-use salted recovery codes, `0600` + `.gitignore` protection, and SHA-256 hash-chained audit logging:

```bash
upped 2fa setup --label KeePassXC
upped 2fa confirm 123456
upped cert revoke prod-client --reason "stolen" --totp 654321
upped 2fa recover XXXX-XXXX-XXXX-XXXX --disable
```

See the [Optional 2FA & Recovery Guide](./docs/SECURITY_2FA.md) for complete setup, MCP (`upped_2fa_status`, `upped_2fa_verify`), and break-glass recovery instructions.

## Managing Prompt Memory and Token Usage

Personal rules and engineering conventions that you repeat across sessions can be stored once in `~/.upped/memory.json` and propagated to every agent's instructions file (`GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, `.cursor/rules/upped.mdc`, and `copilot-instructions.md`).

```bash
upped mem add "Always run tests and lint before committing" --tag workflow
upped mem ls
upped mem find lint
upped mem rm m1
upped apply
```

`upped` tracks an estimated token count per memory item and writes entries strictly between `<!-- upped:start -->` and `<!-- upped:end -->` markers so handwritten instructions outside that block stay untouched. When Learn Auto-Sync is enabled against a verified private kit repository, `upped mem add` and `upped_memory_save` also commit and push new memory automatically right after saving. Running `upped tune --apply` removes duplicate memory items automatically to keep prompt overhead small.

To see how many tokens your agents consume over time, check the unified usage dashboard.

```bash
upped usage
upped usage 7
upped usage add claude claude-sonnet-4 12000 4000
```

The dashboard aggregates usage records across agents and displays totals, estimated cost, and visual breakdowns by agent and by model.

## Secret and Privacy Protection

Syncing agent setups across machines can accidentally expose API tokens, auth headers, private IP addresses, local home paths, or personal notes if pushed to a public repository. `upped` protects your kit with three layers of defense:

1. **Automatic secret parameterization:** `upped init`, `upped scan`, `upped learn`, and `upped get` detect sensitive MCP `env` and `headers` values and replace them with `${VAR}` placeholders so raw credentials never enter `~/.upped`.
2. **Private-first sync and auto-sync gate:** `upped sync` creates private GitHub repositories by default. `upped learn` auto-sync only pushes when the remote repository is verified private; if the remote is public or its visibility cannot be verified, `upped learn` returns `guarded` and keeps changes local.
3. **Two-stage public publish guard (`upped audit --public`):** Before any public repository sync, `upped` requires both deterministic scanning and semantic review:

```bash
# Stage 1: deterministic secret and privacy scan
upped audit --public

# Safe autofix: parameterize MCP secrets, redact tokens, normalize home paths to ~/
upped audit --public --fix

# Explicit public publish after Stage 1 (0 critical/high) and Stage 2 LLM review
upped sync --public --accept-public
```

| Stage | What It Inspects | Action on Findings |
| --- | --- | --- |
| Stage 1 (Deterministic Rules) | `mcp/*.json` (`env`, `headers`, `args`, `url`), `skills/*/SKILL.md`, `memory.json`, `upped.json`, `router.json` for API keys, bearer tokens, PEM keys, DB URIs, private or raw IPs, credential paths, confidential markers, emails, and local home paths | Blocks sync on critical or high findings; `upped audit --public --fix` parameterizes secrets into `${VAR}`, redacts raw tokens, and normalizes home paths to `~/` |
| Stage 2 (LLM Semantic Review) | Structured `publicInventory` listing all public skills, MCP configs, and `memoryPreviews` for implicit private context (real names, employer or client names, internal project IDs, codenames, personal rules) | Presents findings and asks the user to choose **Autofix** or **Cancel**; `upped_sync` enforces both `acceptPublic=true` and `llmReviewed=true` |

## Diagnostics and Optimization

When an agent setup feels slow or broken, run `doctor` and `tune` to inspect and clean up your configuration.

```bash
upped doctor
upped doctor --fix
```

`doctor` checks manifest validity, malformed agent JSON files, missing MCP binaries, exposed secret keys, oversized skills, memory size, and GitHub authentication status, then reports a health score with concrete fixes. Adding `--fix` automatically repairs safe issues such as uninitialized stores and unredacted MCP environment secrets.

To trim unnecessary context overhead, run `tune`.

```bash
upped tune
upped tune --apply
```

`tune` estimates token savings from deferring excess eager MCP servers, trimming large skills, removing duplicate memory items, and balancing heavy model usage. Passing `--apply` marks excess MCP servers as lazy, deduplicates memory entries, and writes the optimized profile.

## Security and Limitations

> [!WARNING]
> **No guarantee on agent execution or heuristic secret redaction.** AI coding agents invoked through `upped run` or connected via `upped mcp` can make mistakes, execute unintended shell commands, or modify and delete files. Always review changes and isolate high-risk workflows.

Keep the following operational boundaries in mind when running `upped`:

- **Autonomous execution modes:** Flags such as `--auto` and `--yolo` forward permissive approval modes to third-party agent CLIs. Confirm the target command with `--dry-run` first, and prefer `--safe` or `--sandbox` for unfamiliar repositories.
- **Two-stage public publish guard:** Always review both Stage 1 rule findings (`upped audit --public`) and Stage 2 semantic review items (skills, MCP configs, and personal memory entries) plus `git diff` inside `~/.upped` before pushing to a public repository.
- **Third-party extension packs:** Running `upped get owner/repo` imports skills and MCP server definitions from an external repository that may run arbitrary local commands once applied. Inspect any community repository before installing it.
- **Environment responsibility and liability:** Security depends on your local machine permissions, GitHub visibility settings, and underlying agent versions. `upped` is built on the experimental `up` toolchain and is provided as-is without warranty or liability for unintended agent actions, data loss, or credential exposure.

## Upgrading & Auto-Update

`upped` includes a built-in `upped upgrade` command (works in both CLI and `upped shell`) plus a non-intrusive, 24-hour cached background update notice on `stderr` (automatically suppressed for `upped mcp`, `--json`, non-TTY pipes, and CI).

<p align="center">
  <img src="./docs/assets/upgrade-demo.svg" width="800" alt="upped auto-update notice and upgrade demo" />
</p>

```bash
upped upgrade --check         # check latest release without modifying binaries
upped upgrade                 # upgrade in place with SHA256 verification
upped upgrade --from-source   # build from source via `up build`
UPPED_NO_UPDATE_CHECK=1 upped doctor   # disable auto-update notice
```

See [`docs/UPGRADING.md`](./docs/UPGRADING.md) for full details.

## Further Reading

- [`docs/UPGRADING.md`](./docs/UPGRADING.md) — self-upgrade command, SHA256 verification, and auto-update controls
Browse the full command list in the [Command Reference](./docs/COMMANDS.md), check supported agent paths and MCP tools in the [Agent Integration Guide](./docs/AGENTS.md), review E2EE certificate distribution and zero-trust security in the [Certificate Transfer & Security Guide](./docs/CERTS.md), or learn how to package a shareable pack in the [Extension Guide](./docs/EXTENSIONS.md).

## License

Released under the [Apache License 2.0](LICENSE).
