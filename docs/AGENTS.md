# Agent Integration Guide

`upped` maps each AI coding agent's native configuration paths into a single canonical layout inside `~/.upped`. The table below lists the paths inspected by `upped scan`, updated by `upped apply`, and wired by `upped plug`.

| Agent ID | Tool | Skills Directory | MCP Config File | Rules / Memory File |
| --- | --- | --- | --- | --- |
| `gemini` | Antigravity / Gemini | `~/.gemini/config/skills` | `~/.gemini/config/mcp_config.json` | `~/.gemini/GEMINI.md` |
| `claude` | Claude Code | `~/.claude/skills` | `~/.claude.json` | `~/.claude/CLAUDE.md` |
| `codex` | Codex CLI | `~/.codex/skills` | `~/.codex/mcp.json` | `~/.codex/AGENTS.md` |
| `cursor` | Cursor | `~/.cursor/skills` | `~/.cursor/mcp.json` | `~/.cursor/rules/upped.mdc` |
| `copilot` | GitHub Copilot | `~/.copilot/skills` | `~/.copilot/mcp-config.json` | `~/.copilot/copilot-instructions.md` |
| `opencode` | OpenCode | `~/.config/opencode/skills` | `~/.config/opencode/opencode.json` | `~/.config/opencode/AGENTS.md` |

## One-Line Plugin Attach

Run `plug` to install both the bundled `upped` skill and the local `upped mcp` server entry into every detected agent.

```bash
upped plug
```

Existing MCP servers and unrelated keys inside each config file are preserved. To attach to one specific agent, pass its id, such as `upped plug claude`.

Once attached, agents can call thirty-one local MCP tools over stdio without installing any separate communication tool:

- `upped_scan`: Scan local agents and generalize skills and MCP servers (redacting raw `env` and `headers` secrets)
- `upped_learn`: Call once after the user teaches a new rule or skill; runs one lookup, reports added or updated items, and auto-syncs only to a private kit repository (`dryRun`, `noSync`, and `autoSync` toggle)
- `upped_list`: List tracked skills, MCP servers, installed packs, and memory stats
- `upped_apply`: Propagate tracked items to local agents with optional dry-run preview (automatically skipping and pruning items restricted to other hosts)
- `upped_host`: List, set, clear, or check host-scoped activation rules across skills, MCP servers, plugins, and packs (`action`: `list|set|clear|check`)
- `upped_audit`: Run Stage 1 rule-based secret/privacy inspection (with optional safe autofix) and emit the Stage 2 LLM review inventory before public publishing
- `upped_sync`: Sync `~/.upped` to GitHub with private-tier safety checks and mandatory 2-stage public audit + LLM review gate (`acceptPublic=true` and `llmReviewed=true`)
- `upped_get`: Pull and install a public community extension pack
- `upped_memory_save`: Save a personal prompt memory entry (auto-syncs to a private remote when learn auto-sync is on)
- `upped_memory_search`: Search stored memory entries
- `upped_usage`: Summarize unified token usage across agents
- `upped_doctor`: Run diagnostics and optional safe auto-fixes
- `upped_tune`: Analyze token overhead and optionally apply optimizations
- `upped_route`: Inspect routing priorities, token quotas, and execution modes
- `upped_run`: Plan or run a routed prompt across configured agents
- `upped_comm_host`: Start a built-in `upcom` encrypted zero-server agent group and return its join code
- `upped_comm_join`: Join an encrypted agent or peer group with a join code
- `upped_comm_peers`: List distinct peer handles currently in the active communication group
- `upped_comm_status`: Publish or inspect out-of-band structured presence (worktree, branch, task, 1-line plan, claimed files) and check edit conflicts without polluting agent context windows
- `upped_comm_send`: Send an end-to-end encrypted message to one peer or `all`
- `upped_comm_wait`: Reactively wait on the event loop for the next incoming message, file, or clipboard item
- `upped_comm_inbox`: Read buffered incoming messages, received files, and clipboard events without blocking
- `upped_comm_send_file`: Transfer a local binary file in E2EE chunks with SHA-256 verification
- `upped_comm_clipboard`: Push text or the local system clipboard directly to a remote peer
- `upped_comm_doctor`: Diagnose local sockets, clipboard backend, reachability, and firewall fallbacks
- `upped_comm_leave`: Leave or shut down the active communication session
- `upped_cert_list`: List managed certificates, CRL count, emergency lockdown state, IP rules, and approve/deny/pending counts
- `upped_cert_manage`: Register (`add`), `issue`, inspect (`info`), `revoke` (with `cascade`/`autoDeny`/`wipe`), `unrevoke`, `rotate` certificates, or toggle `lockdown_on`/`lockdown_off`
- `upped_cert_policy`: Manage IPv4/IPv6 CIDR rules (`ip_allow`, `ip_deny`, `ip_rm`, `ip_policy`, `ip_check`), approve/deny lists (`approve`, `deny`, `access_rm`, `access_mode`, `pending`), and dry-run zero-trust `check`
- `upped_cert_audit`: Query filtered audit logs (`list`), verify SHA-256 hash-chain integrity (`verify`), summarize (`stats`), `export` (`jsonl`/`json`/`csv`), `rotate`, or `prune`
- `upped_cert_transfer`: Transfer certificates over built-in `upcom` E2EE channels (`send`, `recv`), `broadcast_revoke`, or `crl_export`/`crl_import`

## Portable Execution Mode Translation

`upped run` maps unified mode flags to each agent's native immediate-invoke, approval, and sandboxing syntax:

| Agent | Invoke Pattern | `--safe` | `--auto` | `--sandbox` | `--yolo` |
| --- | --- | --- | --- | --- | --- |
| `claude` | `claude --model <m> ... -p <prompt>` | `--permission-mode default` | `--permission-mode acceptEdits` | `--permission-mode plan` | `--dangerously-skip-permissions` |
| `codex` | `codex exec -m <m> ... <prompt>` | `--sandbox read-only` | `--full-auto` | `--sandbox workspace-write` | `--dangerously-bypass-approvals-and-sandbox` |
| `gemini` | `gemini -m <m> ... -p <prompt>` | default | `--approval-mode auto_edit` | `--sandbox` | `--yolo` |
| `copilot` | `copilot --model <m> ... -p <prompt>` | default | `--allow-all-tools` | `--deny-tool shell` | `--allow-all-tools --allow-all-paths` |
| `opencode` | `opencode run -m <m> ... <prompt>` | default | `--auto` | `--readonly` | `--auto` |

To point a route at a custom wrapper binary, pass `--bin <path>` to `upped route set <agent>` or set `UPPED_AGENT_BIN_<AGENT>` in your environment.

To detach `upped` later without affecting other tools, run `upped unplug` or `upped unplug claude`.
