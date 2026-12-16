# Certificate Transfer & Zero-Trust Security Guide (`upped cert`)

When working across multiple computers, servers, and AI coding environments, syncing skills and MCP configs through GitHub is easy — but **private certificates and credentials** (`.pem`, `.crt`, `.key`, `.p12`, `.pfx`, SSH keys, mTLS client certificates, and managed device credentials) must **never** be pushed to a Git repository.

`upped cert` solves this by combining the built-in [`upcom`](https://github.com/KennethanCeyer/upcom) end-to-end encrypted (E2EE) peer-to-peer engine with a local zero-trust security vault (`~/.upped/certs/`), rapid incident-response revocation, IPv4/IPv6 CIDR rules, approve/deny access lists, and a tamper-evident SHA-256 hash-chained audit log.

---

## Architecture & Security Model

```
┌───────────────────────────┐            upcom E2EE TCP / 0600 Unix IPC            ┌───────────────────────────┐
│   Host Machine (Sender)   │ ──────────────────────────────────────────────────▶  │  Target Machine (Client)  │
│  upped cert share <cert>  │ ◀── authenticated knock + AEAD + SHA-256 verify ───  │  upped cert recv <code>   │
└─────────────┬─────────────┘                                                      └─────────────┬─────────────┘
              │                                                                                  │
              ▼                                                                                  ▼
  6-Stage Zero-Trust Policy Gate:                                                   Receiver Verification:
   1. Emergency Lockdown check                                                       1. SHA-256 constEq verify
   2. Revocation (CRL) & Expiry + Host scope                                         2. Local CRL rejection check
   3. Explicit Deny List (always overrides approve)                                  3. Expiry check
   4. IPv4 / IPv6 CIDR Rules + Default Policy                                        4. chmod 600 persistence
   5. Approve List (strict mode / --require-approval -> pending queue)               5. Hash-chained audit log
   6. Session TTL & Max-Uses quota -> Hash-Chained Audit Log
```

### Canonical Local Vault Layout (`~/.upped/certs/`)

`upped` automatically adds `certs/` to `~/.upped/.gitignore` so certificate payloads, keys, access policies, and audit logs are **never** staged or pushed during `upped sync` or `upped learn`. All files inside `~/.upped/certs/` are written with owner-only `0600` permissions on Unix systems.

| Path | Purpose |
| --- | --- |
| `~/.upped/certs/registry.json` | Tracked certificate metadata, SHA-256 fingerprints, Certificate Revocation List (`crl`), rotation lineage (`replaces`/`replacedBy`), and emergency lockdown state |
| `~/.upped/certs/files/<id><ext>` | Binary-safe stored certificate payloads (`0600`) |
| `~/.upped/certs/policy.json` | IPv4/IPv6 CIDR rules, default IP policy (`allow`/`deny`), access mode (`open`/`strict`), approve list, deny list, and pending approval requests |
| `~/.upped/certs/audit.jsonl` | Append-only, SHA-256 hash-chained audit log (`prevHash` → `hash`) |
| `~/.upped/certs/audit_archive/` | Rotated audit log archives linked to the active chain via genesis tip hashes |

---

## 1. Managing Certificates & E2EE Multi-Computer Transfer

### Registering Existing Certificates or Issuing Managed Device Certificates

Register any existing TLS/mTLS certificate, private key, SSH key, or PKCS#12 binary bundle (`.pem`, `.crt`, `.key`, `.p12`, `.pfx`, `id_ed25519`), or issue a fresh managed device certificate:

```bash
# Register an existing TLS/mTLS certificate or binary PKCS#12 bundle
upped cert add ./prod-client.p12 --name prod-client --kind bundle --subject ops-laptop --ttl 86400 --hosts "mac-*,linux-*"

# Issue a managed device certificate with expiry and host scope
upped cert issue workstation-cert --subject dev-laptop --ttl 604800 --hosts "workstation-*"

# List active certificates (pass --all to include revoked entries)
upped cert ls
upped cert ls --all

# Inspect full SHA-256 fingerprint, status, host scope, and rotation lineage
upped cert info prod-client
```

### One-Command E2EE Transfer Between Computers

Start an ephemeral E2EE transfer session on the source computer using built-in `upcom`:

```bash
# Source computer: host a single-use, passphrase-protected, approval-gated transfer
upped cert share prod-client \
  --pass "one-time-secret" \
  --ttl 300 \
  --max-uses 1 \
  --require-approval
```

On the destination computer, receive and verify the certificate in one line:

```bash
# Target computer: connect over E2EE upcom, verify SHA-256, install with chmod 600
upped cert recv <JOIN_CODE> --name dev-laptop --pass "one-time-secret" --out ~/.certs/
```

When you already have an active `upped comm` group running across machines, you can also push a certificate directly to a peer:

```bash
upped cert send dev-laptop prod-client --code <JOIN_CODE>
```

For same-machine transfers between isolated user processes, pass `--local` to `upped cert share` to use owner-only (`0600`) Unix Domain Socket IPC with zero open network ports.

---

## 2. Rapid Incident Response (Revocation, Rotation, CRL & Lockdown)

When a certificate is leaked, a laptop is lost, or a peer is compromised, respond immediately with one command:

### Immediate Revocation (`cert revoke`)

```bash
# Revoke a single certificate by ID, name, or SHA-256 fingerprint prefix
upped cert revoke prod-client --reason "laptop-stolen"

# Full containment in one command:
#   --cascade   revoke all other active certs sharing the same subject
#   --deny      add both the fingerprint and subject to the deny list
#   --wipe      delete the stored local key/cert payload from disk
#   --broadcast push a real-time revocation notice over an active upcom group
upped cert revoke prod-client \
  --reason "compromised-workstation" \
  --cascade --deny --wipe --broadcast --code <JOIN_CODE>
```

### Atomic Rotation (`cert rotate`)

Atomically revoke an existing certificate (marking it `superseded-by-rotation`), register or issue its replacement, and record bidirectional `replaces` / `replacedBy` lineage:

```bash
# Rotate a managed device certificate
upped cert rotate workstation-cert --ttl 604800 --reason "scheduled-rotation"

# Rotate with a newly issued PEM/P12 file
upped cert rotate prod-client --file ./prod-client-v2.p12 --ttl 86400
```

### Portable CRL Sync (`cert crl`)

Export and import Certificate Revocation Lists across air-gapped or multi-machine environments:

```bash
upped cert crl ls
upped cert crl check prod-client
upped cert crl export ./revoked-crl.json
upped cert crl import ./revoked-crl.json
```

If a certificate was revoked by mistake, restore it with `upped cert unrevoke <id> --reason "verified-safe"` (logged as a `warn` audit event).

### Emergency Lockdown Kill-Switch (`cert lockdown`)

Freeze **all** outgoing and incoming certificate transfers immediately during an active security incident:

```bash
upped cert lockdown on --reason "suspected-credential-breach"
upped cert lockdown          # inspect current lockdown status
upped cert lockdown off --reason "incident-contained"
```

---

## 3. IP Rules (`upped cert ip`)

Enforce fine-grained IPv4 and IPv6 exact IP and CIDR network policies on every certificate transfer request.

### Rule Evaluation Semantics

1. Expired rules (`--ttl`) are ignored automatically.
2. Matching rules are ordered by **priority ascending** (lower number = higher precedence, default `100`).
3. At equal priority, **`deny` always overrides `allow`**.
4. IPv4-mapped IPv6 addresses (`::ffff:192.168.1.50`) normalize cleanly to IPv4, bracketed IPv6 (`[::1]`) and zone IDs (`fe80::1%eth0`) are normalized automatically, and local Unix IPC connections map to `127.0.0.1`.
5. If no rule matches, the configured **default IP policy** (`allow` or `deny`) decides.

```bash
# Zero-trust default-deny mode: only explicitly allowed subnets may connect
upped cert ip policy deny

# Allow corporate VPN & loopback, block a specific compromised IP at higher priority
upped cert ip allow 127.0.0.1/32 --priority 10 --note "local loopback"
upped cert ip allow 10.20.0.0/16 --priority 20 --note "office wireguard vpn"
upped cert ip allow fd00::/8     --priority 20 --note "internal ipv6 ula"
upped cert ip deny  10.20.4.99/32 --priority 5 --note "stolen laptop" --ttl 86400

# Inspect rules, dry-run evaluate any IP, or remove a rule
upped cert ip ls
upped cert ip check 10.20.4.99
upped cert ip check 10.20.1.15
upped cert ip rm 10.20.4.99/32
```

---

## 4. Approve / Deny Lists & Pending Approvals (`upped cert access`)

Control access by peer handle, hostname glob (`mac-*`), or certificate SHA-256 fingerprint.

### Access Modes

- `open` (default): Peers pass unless blocked by lockdown, revocation, host scope, deny list, IP rules, or per-share `--require-approval`.
- `strict`: Peers **must** have an active entry on the approve list. Unapproved peers are paused into the **pending approval queue** (`req-...`) and receive a `pending` response until an operator approves or denies them.
- **Deny always overrides approve**: Adding a target to the deny list immediately removes it from both the approve list and pending queue.

```bash
# Require explicit approval for every peer
upped cert access mode strict

# Pre-approve trusted workstations (with optional TTL)
upped cert approve alice-mac --kind peer --note "Alice MacBook Pro" --ttl 86400
upped cert approve "ops-*" --kind host --note "Ops cluster hosts"

# Block a compromised peer or leaked fingerprint immediately
upped cert deny rogue-laptop --kind peer --reason "compromised"
upped cert deny <SHA256_PREFIX> --kind fingerprint --reason "leaked-key"

# Review pending requests and approve directly by request ID
upped cert pending
upped cert approve req-a1b2c3 --note "confirmed out-of-band"

# Inspect full policy state, dry-run check any combination, or remove an entry
upped cert access ls
upped cert check alice-mac 10.20.1.15 prod-client
upped cert access rm rogue-laptop
```

---

## 5. Tamper-Evident Audit Log Management (`upped cert audit`)

Every certificate lifecycle action, policy change, revocation, lockdown toggle, and transfer attempt (allowed, denied, revoked, or pending) is appended to `~/.upped/certs/audit.jsonl`.

Each JSONL entry records `seq`, `ts`, `event`, `severity` (`info`/`warn`/`critical`), `actor`, `peer`, `ip`, `certId`, `fingerprint`, `decision`, `reason`, `detail`, `prevHash`, and `hash`, where:

```text
hash = SHA256(seq|ts|event|severity|actor|peer|ip|certId|fingerprint|decision|reason|detail|prevHash)
```

Any deletion, reordering, or single-character modification breaks the hash chain and is immediately flagged by both `upped cert audit verify` and `upped doctor`.

```bash
# Query audit events with multi-dimensional filters
upped cert audit ls --limit 25
upped cert audit ls --decision deny --severity warn
upped cert audit ls --peer alice-mac --ip 10.20 --cert prod-client

# Verify cryptographic SHA-256 hash-chain integrity across every line
upped cert audit verify

# View summary counts by decision, severity, unique peers, and unique IPs
upped cert audit stats

# Export for SIEM ingestion or compliance reporting (jsonl, json, or csv)
upped cert audit export ./security-audit.csv --format csv
upped cert audit export ./security-audit.json --format json --limit 500

# Archive current log into ~/.upped/certs/audit_archive/ and start a linked fresh chain
upped cert audit rotate --keep 10

# Retention management (keeps latest N active entries cleanly re-chained + archive cap)
upped cert audit prune --max-entries 1000 --keep-archives 10
```

---

## 6. MCP Tools & Diagnostics Integration

When `upped` is attached to AI coding agents (`upped plug`), five dedicated MCP tools expose the entire certificate & security control plane over stdio JSON-RPC 2.0:

| MCP Tool | Capabilities |
| --- | --- |
| `upped_cert_list` | List certificates, CRL count, lockdown state, IP rule count, and approve/deny/pending counts |
| `upped_cert_manage` | `add`, `issue`, `info`, `revoke` (`cascade`/`autoDeny`/`wipe`), `unrevoke`, `rotate`, `lockdown_on`, `lockdown_off` |
| `upped_cert_policy` | `ip_list`, `ip_allow`, `ip_deny`, `ip_rm`, `ip_policy`, `ip_check`, `access_list`, `approve`, `deny`, `access_rm`, `access_mode`, `pending`, `check` |
| `upped_cert_audit` | `list` (filtered), `verify` (hash-chain), `stats`, `export` (`jsonl`/`json`/`csv`), `rotate`, `prune` |
| `upped_cert_transfer` | `send`, `recv`, `broadcast_revoke`, `crl_export`, `crl_import` |

`upped doctor` also automatically checks certificate security health:
- Warns if emergency lockdown is active
- Reports a critical error if `audit.jsonl` hash-chain tampering is detected
- Warns if tracked certificates have expired and need `upped cert rotate`
