---
title: Local Development
summary: Set up Karyakarta for local development
---

Run Karyakarta locally with zero external dependencies.

## Prerequisites

- Node.js 20+
- pnpm 9+

## Start Dev Server

```sh
pnpm install
pnpm dev
```

This starts:

- **API server** at `http://localhost:3100`
- **UI** served by the API server in dev middleware mode (same origin)

No Docker or external database required. Karyakarta uses embedded PostgreSQL automatically.

## One-Command Bootstrap

For a first-time install:

```sh
pnpm karyakarta run
```

This does:

1. Auto-onboards if config is missing
2. Runs `karyakarta doctor` with repair enabled
3. Starts the server when checks pass

## Bind Presets In Dev

Default `pnpm dev` stays in `local_trusted` with loopback-only binding.

To open Karyakarta to a private network with login enabled:

```sh
pnpm dev --bind lan
```

For Tailscale-only binding on a detected tailnet address:

```sh
pnpm dev --bind tailnet
```

Legacy aliases still work and map to the older broad private-network behavior:

```sh
pnpm dev --tailscale-auth
pnpm dev --authenticated-private
```

Allow additional private hostnames:

```sh
pnpm karyakarta allowed-hostname dotta-macbook-pro
```

For full setup and troubleshooting, see [Tailscale Private Access](/deploy/tailscale-private-access).

## Health Checks

```sh
curl http://localhost:3100/api/health
# -> {"status":"ok"}

curl http://localhost:3100/api/companies
# -> []
```

## Safe Worktree Bootstrap for Local Agent Runs

For safer parallel local experiments, initialize a dedicated worktree instance instead of reusing your main checkout:

```sh
pnpm karyakarta worktree:make local-lab --seed-mode minimal
cd ~/karyakarta-local-lab
pnpm karyakarta worktree env                       # inspect generated env exports
eval "$(pnpm karyakarta worktree env)"             # bash/zsh
pnpm karyakarta run
pnpm karyakarta doctor
```

If the experiment gets noisy, repair or reseed the worktree without touching the main branch:

```sh
pnpm karyakarta worktree repair --branch karyakarta-local-lab
pnpm karyakarta worktree reseed --from . --to karyakarta-local-lab
```

When done, shut it down and remove the isolated state explicitly:

```sh
pnpm karyakarta worktree:cleanup local-lab --force
```

## Reset Dev Data

To wipe local data and start fresh:

```sh
rm -rf ~/.karyakarta/instances/default/db
pnpm dev
```

## Data Locations

| Data | Path |
|------|------|
| Config | `~/.karyakarta/instances/default/config.json` |
| Database | `~/.karyakarta/instances/default/db` |
| Storage | `~/.karyakarta/instances/default/data/storage` |
| Secrets key | `~/.karyakarta/instances/default/secrets/master.key` |
| Logs | `~/.karyakarta/instances/default/logs` |

Override with environment variables:

```sh
KARYAKARTA_HOME=/custom/path KARYAKARTA_INSTANCE_ID=dev pnpm karyakarta run
```
