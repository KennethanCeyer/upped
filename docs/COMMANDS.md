# Command Reference

Every `upped` operation runs as a short one-line command. Running `upped` with no arguments opens an interactive shell that accepts the same commands and preserves command history.

## Setup and Sync

Use these commands to collect local agent setups, inspect your canonical store, and sync across machines.

| Command | Description |
| --- | --- |
| `upped` / `upped shell` | Launch the interactive shell |
| `upped init` | Initialize `~/.upped` and scan local agents |
| `upped scan [agent]` | Discover and generalize skills and MCP entries |
| `upped ls` | Show tracked skills, MCP servers, packs, memory, and agents |
| `upped apply [agent] [--dry-run]` | Apply tracked skills, MCP configs, and memory to local agents |
| `upped sync [--public] [--accept-public] [--repo name] [-m msg]` | Sync `~/.upped` to GitHub |
| `upped pull [owner/repo] [--no-apply]` | Pull your kit from GitHub and apply it locally |

When `upped sync` creates a new repository, it checks whether the authenticated GitHub account can create private repositories. Private is the default when supported. If private repositories are unavailable on the account, `upped` shows a public-repository caution and requires explicit confirmation, or `--accept-public` in non-interactive runs.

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

## Agent Integration, Memory, Usage, and Optimization

Attach `upped` to AI agents and keep prompt memory, token spend, and configuration health under control.

| Command | Description |
| --- | --- |
| `upped plug [agent]` | Attach the `upped` skill and local MCP server in one line |
| `upped unplug [agent]` | Detach `upped` from local agents |
| `upped mem add <text> [--tag tag]` | Save a personal prompt memory entry |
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
- `UPPED_AGENT_BIN_<AGENT>`: Override an agent executable path (for example `UPPED_AGENT_BIN_CLAUDE`).
- `UPPED_NONINTERACTIVE=1`: Disable interactive confirmation prompts in scripts or CI.

Pass `--no-color` or `--color` to any command to override automatic terminal color detection.
