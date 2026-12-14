# Extension Guide

Any public GitHub repository packaged in the `upped` extension layout can be installed in one line.

```bash
upped get owner/repo
```

To pin a specific tag or branch, append `@ref` to the slug.

```bash
upped get owner/repo@v1.0.0
```

`upped` fetches the repository into `~/.upped/packs/`, imports its skills and MCP entries, replaces any raw secret values in environment variables with `${VAR}` placeholders, and applies the installed items to your local agents.

## Repository Layout

To share your own skills or MCP bundle, create a public GitHub repository using the layout below.

```text
my-kit.upped/
├── upped.json          # Optional manifest with inline MCP definitions
├── skills/
│   └── code-review/
│       └── SKILL.md
└── mcp/
    └── docs.json
```

If you are sharing a single skill, placing `SKILL.md` directly at the repository root is enough for `upped get owner/repo` to recognize and install it.

Each file under `mcp/` follows this format:

```json
{
  "name": "docs",
  "command": "npx",
  "args": ["-y", "@example/docs-mcp"],
  "env": {
    "DOCS_API_KEY": "${DOCS_API_KEY}"
  },
  "lazy": false
}
```

When an extension is no longer needed, run `upped rm owner/repo` to remove the pack along with the skills and MCP entries it installed.
