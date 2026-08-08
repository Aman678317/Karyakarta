---
title: Setup Commands
summary: Onboard, run, doctor, and configure
---

Instance setup and diagnostics commands.

## `karyakarta run`

One-command bootstrap and start:

```sh
pnpm karyakarta run
```

Does:

1. Auto-onboards if config is missing
2. Runs `karyakarta doctor` with repair enabled
3. Starts the server when checks pass

Choose a specific instance:

```sh
pnpm karyakarta run --instance dev
```

## `karyakarta onboard`

Interactive first-time setup:

```sh
pnpm karyakarta onboard
```

If Karyakarta is already configured, rerunning `onboard` keeps the existing config in place. Use `karyakarta configure` to change settings on an existing install.

First prompt:

1. `Quickstart` (recommended): local defaults (embedded database, no LLM provider, local disk storage, default secrets)
2. `Advanced setup`: full interactive configuration

Start immediately after onboarding:

```sh
pnpm karyakarta onboard --run
```

Non-interactive defaults + immediate start (opens browser on server listen):

```sh
pnpm karyakarta onboard --yes
```

On an existing install, `--yes` now preserves the current config and just starts Karyakarta with that setup.

## `karyakarta doctor`

Health checks with optional auto-repair:

```sh
pnpm karyakarta doctor
pnpm karyakarta doctor --repair
```

Validates:

- Server configuration
- Database connectivity
- Secrets adapter configuration, including AWS Secrets Manager non-secret env
  config when selected
- Storage configuration
- Missing key files

## `karyakarta configure`

Update configuration sections:

```sh
pnpm karyakarta configure --section server
pnpm karyakarta configure --section secrets
pnpm karyakarta configure --section storage
```

`--section secrets` updates the deployment-level provider used as the fallback
for secrets that do not target a specific company vault. Per-company provider
vaults (named instances, default vault selection, multiple vaults per provider,
coming-soon GCP/Vault) live in the board UI under
`Company Settings → Secrets → Provider vaults` and the
`/api/companies/{companyId}/secret-provider-configs` API.

## `karyakarta env`

Show resolved environment configuration:

```sh
pnpm karyakarta env
```

This now includes bind-oriented deployment settings such as `KARYAKARTA_BIND` and `KARYAKARTA_BIND_HOST` when configured.

## `karyakarta allowed-hostname`

Allow a private hostname for authenticated/private mode:

```sh
pnpm karyakarta allowed-hostname my-tailscale-host
```

## Local Storage Paths

| Data | Default Path |
|------|-------------|
| Config | `~/.karyakarta/instances/default/config.json` |
| Database | `~/.karyakarta/instances/default/db` |
| Logs | `~/.karyakarta/instances/default/logs` |
| Storage | `~/.karyakarta/instances/default/data/storage` |
| Secrets key | `~/.karyakarta/instances/default/secrets/master.key` |

Override with:

```sh
KARYAKARTA_HOME=/custom/home KARYAKARTA_INSTANCE_ID=dev pnpm karyakarta run
```

Or pass `--data-dir` directly on any command:

```sh
pnpm karyakarta run --data-dir ./tmp/karyakarta-dev
pnpm karyakarta doctor --data-dir ./tmp/karyakarta-dev
```
