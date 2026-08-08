---
title: Environment Variables
summary: Full environment variable reference
---

All environment variables that Karyakarta uses for server configuration.

## Server Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3100` | Server port |
| `KARYAKARTA_BIND` | `loopback` | Reachability preset: `loopback`, `lan`, `tailnet`, or `custom` |
| `KARYAKARTA_BIND_HOST` | (unset) | Required when `KARYAKARTA_BIND=custom` |
| `HOST` | `127.0.0.1` | Legacy host override; prefer `KARYAKARTA_BIND` for new setups |
| `DATABASE_URL` | (embedded) | PostgreSQL connection string |
| `KARYAKARTA_HOME` | `~/.karyakarta` | Base directory for all Karyakarta data |
| `KARYAKARTA_INSTANCE_ID` | `default` | Instance identifier (for multiple local instances) |
| `KARYAKARTA_DEPLOYMENT_MODE` | `local_trusted` | Runtime mode override |
| `KARYAKARTA_DEPLOYMENT_EXPOSURE` | `private` | Exposure policy when deployment mode is `authenticated` |
| `KARYAKARTA_API_URL` | (auto-derived) | Karyakarta API base URL. When set externally (e.g., via Kubernetes ConfigMap, load balancer, or reverse proxy), the server preserves the value instead of deriving it from the listen host and port. Useful for deployments where the public-facing URL differs from the local bind address. |

## Secrets

| Variable | Default | Description |
|----------|---------|-------------|
| `KARYAKARTA_SECRETS_MASTER_KEY` | (from file) | 32-byte encryption key (base64/hex/raw) |
| `KARYAKARTA_SECRETS_MASTER_KEY_FILE` | `~/.karyakarta/.../secrets/master.key` | Path to key file |
| `KARYAKARTA_SECRETS_STRICT_MODE` | `false` | Require secret refs for sensitive env vars |

## Agent Runtime (Injected into agent processes)

These are set automatically by the server when invoking agents:

| Variable | Description |
|----------|-------------|
| `KARYAKARTA_AGENT_ID` | Agent's unique ID |
| `KARYAKARTA_COMPANY_ID` | Company ID |
| `KARYAKARTA_API_URL` | Karyakarta API base URL (inherits the server-level value; see Server Configuration above) |
| `KARYAKARTA_API_KEY` | Short-lived JWT for API auth |
| `KARYAKARTA_RUN_ID` | Current heartbeat run ID |
| `KARYAKARTA_TASK_ID` | Issue that triggered this wake |
| `KARYAKARTA_WAKE_REASON` | Wake trigger reason |
| `KARYAKARTA_WAKE_COMMENT_ID` | Comment that triggered this wake |
| `KARYAKARTA_APPROVAL_ID` | Resolved approval ID |
| `KARYAKARTA_APPROVAL_STATUS` | Approval decision |
| `KARYAKARTA_LINKED_ISSUE_IDS` | Comma-separated linked issue IDs |

## LLM Provider Keys (for adapters)

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Anthropic API key (for Claude Code adapter) |
| `OPENAI_API_KEY` | OpenAI API key (for Codex adapter) |
