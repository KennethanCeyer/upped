# Upped Optional Two-Factor Authentication (2FA) & Recovery Guide

`upped` provides **optional** RFC 6238 TOTP Two-Factor Authentication compatible with **Google Authenticator**, **KeePassXC**, **KeePassDX**, and **KeePass 2** to guard sensitive certificate operations (`upped cert share|send|revoke|rotate|lockdown`), with single-use salted recovery codes and tamper-evident SHA-256 hash-chained audit logging.

![Upped Optional 2FA Security and Audit Workflow](./images/upped-2fa-security-flow.png)

---

## Security Architecture

- **Optional by default**: When 2FA is not enabled, all `upped` CLI and MCP workflows run with zero extra prompts.
- **GitHub leak protection**: `~/.upped/totp.json` is saved with owner-only `0600` permissions and `totp.json` is automatically added to `~/.upped/.gitignore` so 2FA secrets can NEVER be pushed by `upped sync`.
- **Tamper-evident audit trail**: Every 2FA enrollment, confirmation, verification, failure, lockout, recovery reset, and break-glass event is appended to `~/.upped/certs/audit.jsonl` (verifiable via `upped cert audit verify`).
- **Zero plaintext recovery codes**: 10 single-use 64-bit recovery codes (`XXXX-XXXX-XXXX-XXXX`) are hashed with per-code 128-bit salts and 2,048 rounds of HMAC-SHA256; plaintext is printed **once only**.
- **Anti-replay & brute-force defense**: Rejects reused TOTP codes in the same 30 second window and enforces exponential lockout after 5 consecutive failures (`60s` up to `900s`).
- **Safe MCP exposure**: `upped mcp` exposes `upped_2fa_status` and `upped_2fa_verify` without ever exposing raw TOTP secrets.

---

## Step-by-Step Setup & Usage

### 1. Enroll Google Authenticator or KeePassXC

```bash
upped 2fa setup --account dev-laptop --label KeePassXC
```

Import the printed `otpauth://totp/...` URI into KeePassXC (or enter the grouped Base32 secret into Google Authenticator), then confirm with a live 6 digit code:

```bash
upped 2fa confirm 123456
```

Store the 10 single-use recovery codes printed once in KeePassXC or an offline vault.

### 2. Protected Certificate Operations

When 2FA is enabled, sensitive certificate operations require `--totp <6 digit-code|recovery-code>` (or the `UPPED_TOTP_CODE` environment variable):

```bash
upped cert share prod-client --pass "one-time-secret" --totp 482913
upped cert revoke prod-client --reason "stolen-laptop" --cascade --deny --totp 917204
upped cert rotate workstation-cert --totp 654321
upped cert lockdown on --reason "incident" --totp 339018
```

Verify the tamper-evident audit chain at any time:

```bash
upped cert audit verify
```

---

## Recovery Procedures (If You Lose Your Authenticator)

1. **Use one single-use recovery code for an urgent operation**:
   ```bash
   upped cert lockdown on --reason "urgent" --totp XXXX-XXXX-XXXX-XXXX
   ```
2. **Safely disable lost 2FA & re-enroll a new authenticator**:
   ```bash
   upped 2fa recover XXXX-XXXX-XXXX-XXXX --disable
   upped 2fa setup --label "New Authenticator"
   ```
3. **Rotate recovery codes (requires a live 6 digit TOTP code)**:
   ```bash
   upped 2fa regen 123456
   ```
4. **Local break-glass reset (if both authenticator and all 10 recovery codes are lost)**:
   ```bash
   upped 2fa reset --break-glass --confirm RESET_2FA
   ```
   Logs a `critical` `2fa_break_glass_reset` event into the SHA-256 hash-chained audit log.

---

## Command Reference

| Command | Description |
| --- | --- |
| `upped 2fa status` | Inspect optional 2FA status, remaining recovery codes, protected commands, and lockout timer |
| `upped 2fa setup [--account A] [--label L] [--current C]` | Begin two-step TOTP enrollment (outputs `secret` and `otpauth://` URI) |
| `upped 2fa confirm <6 digit-code>` | Confirm setup with a live code and emit 10 one-time recovery codes |
| `upped 2fa verify <code\|recovery>` | Verify a TOTP or single-use recovery code |
| `upped 2fa recover <recovery-code> [--disable]` | Verify or safely disable 2FA using a single-use recovery code |
| `upped 2fa regen <6 digit-totp>` | Invalidate old recovery codes and generate 10 fresh codes |
| `upped 2fa disable <code\|recovery>` | Disable 2FA after verifying TOTP or recovery code |
| `upped 2fa reset --break-glass --confirm RESET_2FA` | Local break-glass reset with critical audit log entry |
