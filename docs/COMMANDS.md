# Command Reference

Every `upped` operation runs as a short one-line command. Running `upped` with no arguments opens an interactive shell that accepts the same commands and preserves command history.

## Setup and Sync

Use these commands to collect local agent setups, inspect your canonical store, and sync across machines.

| Command | Description |
| --- | --- |
| `upped` / `upped shell` | Launch the interactive shell |
| `upped init` | Initialize `~/.upped` and scan local agents |
| `upped scan [agent]` | Discover and generalize skills and MCP entries |
| `upped learn [--dry-run] [--no-sync]` | One lookup for new or changed skills, MCP entries, and memory, then auto-sync to your private kit repository |
| `upped learn --auto [on\|off]` | Show or persist the learn auto-sync toggle (`autoSync` in `upped.json`) |
| `upped ls` | Show tracked skills, MCP servers, packs, memory, and agents |
| `upped apply [agent] [--dry-run]` | Apply tracked skills, MCP configs, and memory to local agents |
| `upped sync [--public] [--accept-public] [--repo name] [-m msg]` | Sync `~/.upped` to GitHub |
| `upped pull [owner/repo] [--no-apply]` | Pull your kit from GitHub and apply it locally |

When `upped sync` creates a new repository, it checks whether the authenticated GitHub account can create private repositories. Private is the default when supported. If private repositories are unavailable on the account, `upped` shows a public-repository caution and requires explicit confirmation, or `--accept-public` in non-interactive runs.

`upped learn` runs the same scan as `upped scan`, reports only what was added or updated (plus pending store files such as new memory), and then commits and pushes through the normal `upped sync` audit path. Auto-sync pushes only when the store already has a GitHub remote and its visibility is `private` (also verified with `gh repo view` when available). Public or unknown visibility is never pushed automatically; run `upped audit --public`, complete the 2-stage review with explicit confirmation, and then `upped sync`. With auto-sync on, `upped mem add` uses the same private-only path after saving.

## Versioning and Community Extensions

Manage configuration snapshots and install public extension packs shared by other users.

| Command | Description |
| --- | --- |
| `upped tag <version> [message]` | Create an annotated Git snapshot tag |
| `upped history [limit]` | Show recent commits and tags |
| `upped rollback <ref>` | Restore `~/.upped` to a prior tag or commit |
| `upped get <owner/repo[@ref]> [--no-apply]` | Pull and install a public `upped` extension pack |
| `upped rm <pack>` | Remove an installed extension pack and its tracked items |

## Routing and Execution

Run prompts across configured agents in priority order while draining each agent's token budget and translating portable execution modes to native CLI flags.

| Command | Description |
| --- | --- |
| `upped run <prompt> [--auto\|--sandbox\|--yolo\|--safe]` | Route prompt to the highest-priority agent with remaining token budget |
| `upped run <prompt> --agent <id> --model <m>` | Override target agent or model explicitly |
| `upped run <prompt> --dry-run` | Show selected route and translated native command without running |
| `upped run <prompt> -- <native flags...>` | Forward extra native arguments verbatim to the selected agent |
| `upped route` | Display priority order, token burn bars, remaining quota, and status |
| `upped route set <agent> [--priority n] [--budget tok] [--model m] [--mode m] [--arg flag] [--clear-args] [--bin path]` | Configure priority, budget, default mode, custom binary, and persistent native args |
| `upped route enable <agent>` / `disable <agent>` | Toggle an agent route on or off |
| `upped route window <days>` | Set rolling quota window in days (`0` for all time) |
| `upped route reset` | Restore default routing table |

## Built-In Agent Communication (`upcom`)

Connect AI coding agents and machines directly with end-to-end encryption using the built-in `upcom` engine (`upped com` is accepted as an alias for `upped comm`). No separate `upcom` installation is required.

| Command | Description |
| --- | --- |
| `upped comm host [--name N] [--port P] [--ip IP] [--pass S] [--web] [--chat]` | Start an encrypted zero-server peer group and print its join code |
| `upped comm join <code> [--name N] [--pass S] [--timeout MS]` | Join an encrypted group and open the interactive chat shell |
| `upped comm send <peer\|all> <message> [--code C] [--name N]` | Send a one-shot encrypted message to one peer or everyone |
| `upped comm file <peer\|all> <path> [--code C] [--name N]` | Send a binary file in E2EE chunks with SHA-256 verification |
| `upped comm clip <peer\|all> [text] [--code C] [--name N]` | Push local clipboard or inline text to remote peer(s) |
| `upped comm peers [--code C]` | List distinct peer handles in the active group |
| `upped comm inbox [--clear]` | Read buffered incoming messages and received file paths |
| `upped comm code [<code>]` | Inspect the active session code or decode any join code |
| `upped comm doctor [<code>]` | Check local sockets, clipboard backend, reachability, and firewall steps |

## E2EE Certificate Transfer, Revocation, IP Rules & Audit Log (`upped cert`)

Manage local certificates in `~/.upped/certs/` (automatically gitignored and stored with `0600` permissions on Unix), transfer them across machines via built-in `upcom` E2EE channels, respond to leaks immediately, enforce IPv4/IPv6 CIDR rules and approve/deny lists, and verify hash-chained audit logs. See the [Certificate Transfer & Security Guide](./CERTS.md) for detailed workflows.

| Command | Description |
| --- | --- |
| `upped cert add <file> [--name N] [--kind K] [--subject S] [--ttl SEC] [--hosts h1,h2]` | Register an existing certificate/key/bundle (`.pem`, `.crt`, `.key`, `.p12`, `.pfx`, SSH key) |
| `upped cert issue <name> [--subject S] [--ttl SEC] [--hosts h1,h2]` | Issue a managed device certificate with SHA-256 fingerprint and optional expiry |
| `upped cert ls [--all]` | List tracked certificates (`--all` includes revoked entries) |
| `upped cert info <id\|name\|fp>` | Show full SHA-256 fingerprint, status, host scope, and rotation lineage |
| `upped cert share <id\|file> [--pass S] [--ttl SEC] [--max-uses N] [--require-approval] [--local]` | Host an E2EE `upcom` transfer endpoint enforcing lockdown, CRL, deny list, IP rules, and approval queue |
| `upped cert recv [code] [--name N] [--pass S] [--out DIR] [--timeout MS]` | Receive, SHA-256 verify, and securely install a certificate from a sharing host |
| `upped cert send <peer\|all> <id\|file> [--code C] [--pass S]` | Push a certificate directly to a peer in an active `upcom` session |
| `upped cert revoke <id\|fp> [--reason R] [--cascade] [--deny] [--wipe] [--broadcast] [--code C]` | Immediately revoke certificate(s), update CRL, optionally cascade/deny/wipe/broadcast |
| `upped cert unrevoke <id\|fp> [--reason R]` | Restore a mistakenly revoked certificate |
| `upped cert rotate <id> [--file PATH] [--ttl SEC] [--reason R]` | Atomically revoke and replace a certificate while recording `replaces`/`replacedBy` lineage |
| `upped cert crl [ls\|check <id\|fp>\|export [file]\|import <file>]` | Inspect, verify, export, or import the Certificate Revocation List |
| `upped cert lockdown [on\|off\|status] [--reason R]` | Emergency kill-switch freezing all certificate transfers immediately |
| `upped cert ip [ls\|allow <cidr>\|deny <cidr>\|rm <id\|cidr>\|policy <allow\|deny>\|check <ip>]` | Manage IPv4/IPv6 CIDR rules with priority ordering, optional `--ttl`, and default allow/deny policy |
| `upped cert access [ls\|mode <strict\|open>\|rm <target>]` | Inspect approve/deny/pending lists, toggle strict approval mode, or remove entries |
| `upped cert approve <target\|reqId> [--kind peer\|host\|fingerprint] [--note T] [--ttl SEC]` | Approve a peer, host glob, fingerprint, or pending request ID |
| `upped cert deny <target> [--kind peer\|host\|fingerprint] [--reason R] [--ttl SEC]` | Block a target immediately (deny always overrides approve and clears pending requests) |
| `upped cert pending` | List pending certificate transfer approval requests |
| `upped cert check <peer> <ip> [certId]` | Dry-run evaluate the 6-stage zero-trust access policy |
| `upped cert audit [ls\|verify\|stats\|export <file>\|rotate\|prune]` | Filter, cryptographically verify SHA-256 hash chain, summarize, export (`jsonl`/`json`/`csv`), rotate, or prune audit logs |

## Agent Integration, Memory, Usage, and Optimization

Attach `upped` to AI agents and keep prompt memory, token spend, and configuration health under control.

| Command | Description |
| --- | --- |
| `upped plug [agent] [--hosts h1,h2]` | Attach the `upped` skill and local MCP server in one line (optionally host-scoped) |
| `upped unplug [agent]` | Detach `upped` from local agents |
| `upped host [ls\|set\|clear\|check]` | Manage host-scoped activation rules for skills, MCP servers, plugins, and packs |
| `upped mem add <text> [--tag tag]` | Save a personal prompt memory entry (auto-syncs to a private remote when learn auto-sync is on) |
| `upped mem ls` | List stored memory entries |
| `upped mem find <query>` | Search memory entries by text or tag |
| `upped mem rm <id>` | Delete a memory entry by id |
| `upped mem export` | Print the managed markdown memory block |
| `upped usage [days\|all]` | Show unified token usage and estimated cost |
| `upped usage add <agent> <model> <in> <out>` | Append a usage record manually |
| `upped doctor [--fix]` | Audit environment health and fix safe issues |
| `upped tune [--apply]` | Analyze context overhead and apply optimizations |
| `upped mcp` | Run the built-in stdio JSON-RPC 2.0 MCP server |
| `upped help` / `upped version` | Print command summary or current version |

## Environment Variables

- `UPPED_HOME`: Override the default `~/.upped` store directory.
- `UPPED_HOST`: Override the detected local hostname used when evaluating host-scoped rules (`hosts` in skills, MCPs, plugins, and packs).
- `UPPED_AGENT_BIN_<AGENT>`: Override an agent executable path (for example `UPPED_AGENT_BIN_CLAUDE`).
- `UPPED_NONINTERACTIVE=1`: Disable interactive confirmation prompts in scripts or CI.

Pass `--no-color` or `--color` to any command to override automatic terminal color detection.
