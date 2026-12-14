---
name: upped
description: Manage AI dev extensions, skills, local MCP servers, personal prompt memory, GitHub sync, token usage tracking, health checks, optimization, and built-in upcom encrypted agent communication through the upped CLI and local MCP server. Use whenever the user asks to sync, back up, reinstall, inspect, diagnose, optimize, or link AI agents together across machines.
---

# upped

Use the local `upped` MCP tools (or run the `upped` CLI directly) to manage skills, MCP servers, prompt memory, usage metrics, environment sync, and encrypted agent-to-agent communication powered by built-in `upcom`.

## Core Workflow

1. Discover and generalize local agent setups with `upped_scan` (CLI: `upped scan`).
2. Inspect tracked skills, MCP entries, memory rules, and installed community packs with `upped_list` (CLI: `upped ls`).
3. Sync to GitHub with `upped_sync` (CLI: `upped sync`).
   - Private repositories are used by default when the GitHub account supports private repos.
   - If private repositories are unavailable on the account, warn the user before creating a public repository and require explicit approval.
4. Reinstall or propagate configuration to local agents with `upped_apply` (CLI: `upped apply`).
5. Pull public community `upped` extensions with `upped_get` (CLI: `upped get <owner/repo>`).
6. Manage personal prompt memory with `upped_memory_save` and `upped_memory_search` (CLI: `upped mem add`, `upped mem find`).
7. Inspect token usage and optimize setups with `upped_usage`, `upped_doctor`, and `upped_tune`.
8. Route prompts across agents by user priority and remaining token quota with `upped_route` and `upped_run` (CLI: `upped route`, `upped run "<prompt>" --auto|--sandbox|--yolo`).
9. Connect and communicate directly with other agents or machines using built-in `upcom` without installing a separate tool: `upped_comm_host`, `upped_comm_join`, `upped_comm_peers`, `upped_comm_send`, `upped_comm_wait`, `upped_comm_inbox`, `upped_comm_send_file`, `upped_comm_clipboard`, `upped_comm_doctor`, and `upped_comm_leave` (CLI: `upped comm host|join|send|file|clip|peers|inbox|code|doctor`).

## Safety Rules

- Never push raw API tokens or secrets to remote repositories. Always keep secret values parameterized as `${ENV_VAR}` placeholders.
- Never overwrite unmanaged user instructions outside `<!-- upped:start -->` and `<!-- upped:end -->` markers.
- Confirm with the user before creating a public GitHub repository when private repositories are unavailable.
