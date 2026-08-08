# CLI Reference

Karyakarta CLI now supports both:

- installation and lifecycle management (`install`, `uninstall`, `update`, `upgrade`, `service`)
- instance setup/diagnostics (`onboard`, `doctor`, `configure`, `env`, `allowed-hostname`, `env-lab`)
- control-plane client operations (issues, approvals, agents, activity, dashboard)

## Base Usage

Use repo script in development:

```sh
pnpm karyakarta --help
```

Recommended installation and interactive onboarding:

```sh
curl -fsSLO https://karyakarta.ing/install.sh
curl -fsSLO https://karyakarta.ing/install.sh.sha256
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum -c install.sh.sha256
else
  shasum -a 256 -c install.sh.sha256
fi
bash install.sh
```

The checksum detects transfer or publishing mistakes but is served from the
same origin as the installer. Use a release-tag or commit-pinned GitHub copy
when you need an independently hosted source. Piped installs require supported
Node.js, npm, and npx to already be installed; download the script first before
allowing it to bootstrap Node.js with privileged package-manager commands.

First-time local bootstrap from a source checkout:

```sh
pnpm karyakarta run
```

Choose local instance:

```sh
pnpm karyakarta run --instance dev
```

## Install, Update, And Uninstall

Managed installs keep CLI payloads under `~/.karyakarta/cli`, expose a stable
`~/.local/bin/karyakarta` shim, switch versions atomically, and retain two
previous payloads for rollback.

```sh
karyakarta install
karyakarta install --canary
karyakarta install --version <version>
karyakarta install --ref <branch|tag|sha> [--repo owner/repo]
karyakarta update
karyakarta update --latest|--canary|--version <version>
karyakarta update --rollback
karyakarta upgrade
karyakarta uninstall
```

`upgrade` aliases `update`. `uninstall` removes managed code and the shim but
preserves instance data under `~/.karyakarta/instances/`. See
`doc/INSTALLING.md` for installation methods, security notes, PATH setup, and
the complete update and rollback behavior.

## Onboarding And Service Management

Interactive onboarding offers to install a background service on supported
platforms. `--yes` never installs it implicitly; automation must opt in.

```sh
karyakarta onboard
karyakarta onboard --yes
karyakarta onboard --yes --install-service
karyakarta onboard --yes --no-install-service
```

Service lifecycle commands remain under the `service` namespace:

```sh
karyakarta service install [--no-start-now] [--no-start-on-login]
karyakarta service uninstall
karyakarta service start
karyakarta service stop
karyakarta service restart [--wait]
karyakarta service status [--json]
karyakarta service logs [-f]
```

Every service verb supports `--instance <id>` and `--json`. Linux and WSL2 use
a systemd user unit when available; macOS uses a LaunchAgent. Unsupported
environments receive foreground `karyakarta run` guidance.

`karyakarta doctor` includes managed-install and service-health diagnostics in
addition to configuration, storage, database, logging, and port checks.

## Deployment Modes

Mode taxonomy and design intent are documented in `doc/DEPLOYMENT-MODES.md`.

Current CLI behavior:

- `karyakarta onboard` and `karyakarta configure --section server` set deployment mode in config
- server onboarding/configure ask for reachability intent and write `server.bind`
- `karyakarta run --bind <loopback|lan|tailnet>` passes a quickstart bind preset into first-run onboarding when config is missing
- runtime can override mode with `KARYAKARTA_DEPLOYMENT_MODE`
- `karyakarta run` and `karyakarta doctor` still do not expose a direct low-level `--mode` flag

Canonical behavior is documented in `doc/DEPLOYMENT-MODES.md`.

Allow an authenticated/private hostname (for example custom Tailscale DNS):

```sh
pnpm karyakarta allowed-hostname dotta-macbook-pro
```

Bring up the default local SSH fixture for environment testing:

```sh
pnpm karyakarta env-lab up
pnpm karyakarta env-lab doctor
pnpm karyakarta env-lab status --json
pnpm karyakarta env-lab down
```

All client commands support:

- `--data-dir <path>`
- `--api-base <url>`
- `--api-key <token>`
- `--context <path>`
- `--profile <name>`
- `--json`

Company-scoped commands also support `--company-id <id>`.

API base resolution order:

1. `--api-base <url>`
2. `KARYAKARTA_API_URL`
3. selected context profile `apiBase`
4. local Karyakarta config server port
5. `http://localhost:3100`

Connection failures include the attempted URL and a `GET /api/health` check hint.

## Connect Wizard

```sh
pnpm karyakarta connect
```

`connect` confirms the resolved API base, verifies `GET /api/health`, authenticates board access when needed, and saves a persona-aware profile:

- `persona=board` for board operator profiles
- `persona=agent` with `agentId` and `agentName` for agent profiles

Profiles store token env-var names, not plaintext tokens. The wizard prints shell exports for the newly created token.

Use `--data-dir` on any CLI command to isolate all default local state (config/context/db/logs/storage/secrets) away from `~/.karyakarta`:

```sh
pnpm karyakarta run --data-dir ./tmp/karyakarta-dev
pnpm karyakarta issue list --data-dir ./tmp/karyakarta-dev
```

## Context Profiles

Store local defaults in `~/.karyakarta/context.json`:

```sh
pnpm karyakarta context set --api-base http://localhost:3100 --company-id <company-id>
pnpm karyakarta context set --persona agent --agent-id <agent-id> --api-key-env-var-name KARYAKARTA_API_KEY
pnpm karyakarta context show
pnpm karyakarta context list
pnpm karyakarta context use default
```

To avoid storing secrets in context, set `apiKeyEnvVarName` and keep the key in env:

```sh
pnpm karyakarta context set --api-key-env-var-name KARYAKARTA_API_KEY
export KARYAKARTA_API_KEY=...
```

## Company Commands

```sh
pnpm karyakarta company list
pnpm karyakarta company get <company-id>
pnpm karyakarta company current [--company-id <company-id>]
pnpm karyakarta company stats
pnpm karyakarta company create --payload-json '{...}'
pnpm karyakarta company update <company-id> --payload-json '{...}'
pnpm karyakarta company branding:update <company-id> --payload-json '{...}'
pnpm karyakarta company archive <company-id>
pnpm karyakarta company export <company-id> --out ./company --include company,agents,projects,issues,skills
pnpm karyakarta company export:preview <company-id> --payload-json '{...}'
pnpm karyakarta company export:api <company-id> --payload-json '{...}'
pnpm karyakarta company import ./company --target new --new-company-name "Imported Company"
pnpm karyakarta company import:preview <company-id> --payload-json '{...}'
pnpm karyakarta company import:apply <company-id> --payload-json '{...}'
pnpm karyakarta company delete <company-id-or-prefix> --yes --confirm <same-id-or-prefix>
```

Examples:

```sh
pnpm karyakarta company delete PAP --yes --confirm PAP
pnpm karyakarta company delete 5cbe79ee-acb3-4597-896e-7662742593cd --yes --confirm 5cbe79ee-acb3-4597-896e-7662742593cd
```

Notes:

- With agent authentication, `company list` and `company current` are
  agent-safe company selectors. `company list` first tries the board-wide list;
  if that is forbidden, it uses `--company-id`, `KARYAKARTA_COMPANY_ID`, context,
  or `/api/agents/me` and then reads only that scoped company.
- `company create` requires board/instance-admin authentication because it is
  an instance-wide setup command.
- Deletion is server-gated by `KARYAKARTA_ENABLE_COMPANY_DELETION`.
- With agent authentication, company deletion is company-scoped. Use the current company ID/prefix (for example via `--company-id` or `KARYAKARTA_COMPANY_ID`), not another company.

## Issue Commands

```sh
pnpm karyakarta issue list --company-id <company-id> [--status todo,in_progress] [--assignee-agent-id <agent-id>] [--match text]
pnpm karyakarta issue get <issue-id-or-identifier>
pnpm karyakarta issue create --company-id <company-id> --title "..." [--description "..."] [--status todo] [--priority high]
pnpm karyakarta issue update <issue-id> [--status in_progress] [--comment "..."]
pnpm karyakarta issue delete <issue-id> --yes
pnpm karyakarta issue comment <issue-id> --body "..." [--reopen]
pnpm karyakarta issue comments <issue-id> [--limit 50]
pnpm karyakarta issue comment:get <issue-id> <comment-id>
pnpm karyakarta issue comment:delete <issue-id> <comment-id>
pnpm karyakarta issue runs <issue-id-or-identifier>
pnpm karyakarta issue live-runs <issue-id-or-identifier>
pnpm karyakarta issue active-run <issue-id-or-identifier>
pnpm karyakarta issue heartbeat-context <issue-id>
pnpm karyakarta issue checkout <issue-id> --agent-id <agent-id> [--expected-statuses todo,backlog,blocked]
pnpm karyakarta issue release <issue-id>
pnpm karyakarta issue force-release <issue-id>
```

Issue subresources are exposed as Karyakarta API wrappers. Commands that map to broad server schemas accept JSON payloads and validate them with shared schemas before sending.

```sh
pnpm karyakarta issue child:create <issue-id> --payload-json '{"title":"Child task"}'
pnpm karyakarta issue approvals <issue-id>
pnpm karyakarta issue approval:link <issue-id> <approval-id>
pnpm karyakarta issue approval:unlink <issue-id> <approval-id>
pnpm karyakarta issue read <issue-id>
pnpm karyakarta issue unread <issue-id>
pnpm karyakarta issue archive <issue-id>
pnpm karyakarta issue unarchive <issue-id>
pnpm karyakarta issue recovery-actions <issue-id>
pnpm karyakarta issue recovery:resolve <issue-id> --outcome restored --source-issue-status todo
```

```sh
pnpm karyakarta issue documents <issue-id> [--include-system]
pnpm karyakarta issue document:get <issue-id> <key>
pnpm karyakarta issue document:put <issue-id> <key> --body-file ./plan.md [--title Plan]
pnpm karyakarta issue document:lock <issue-id> <key>
pnpm karyakarta issue document:unlock <issue-id> <key>
pnpm karyakarta issue document:revisions <issue-id> <key>
pnpm karyakarta issue document:restore <issue-id> <key> <revision-id>
pnpm karyakarta issue document:delete <issue-id> <key>
```

```sh
pnpm karyakarta issue work-products <issue-id>
pnpm karyakarta issue work-product:create <issue-id> --payload-json '{"type":"pull_request","provider":"github","title":"PR"}'
pnpm karyakarta issue work-product:update <work-product-id> --payload-json '{"status":"archived"}'
pnpm karyakarta issue work-product:delete <work-product-id>
pnpm karyakarta issue interactions <issue-id>
pnpm karyakarta issue interaction:create <issue-id> --payload-json '{"kind":"request_confirmation","payload":{"version":1,"prompt":"Continue?"}}'
pnpm karyakarta issue interaction:accept <issue-id> <interaction-id> [--selected-client-keys key1,key2]
pnpm karyakarta issue interaction:reject <issue-id> <interaction-id> [--reason "..."]
pnpm karyakarta issue interaction:respond <issue-id> <interaction-id> --answers-json '[{"questionId":"q1","optionIds":["yes"]}]'
pnpm karyakarta issue interaction:cancel <issue-id> <interaction-id> [--reason "..."]
```

```sh
pnpm karyakarta issue tree-state <issue-id>
pnpm karyakarta issue tree-preview <issue-id> --payload-json '{"mode":"pause"}'
pnpm karyakarta issue tree-holds <issue-id> [--status active] [--include-members]
pnpm karyakarta issue tree-hold:create <issue-id> --payload-json '{"mode":"pause","reason":"review"}'
pnpm karyakarta issue tree-hold:get <issue-id> <hold-id>
pnpm karyakarta issue tree-hold:release <issue-id> <hold-id> [--payload-json '{"reason":"done"}']
pnpm karyakarta issue attachments <issue-id>
pnpm karyakarta issue attachment:upload <issue-id> --company-id <company-id> --file ./artifact.txt
pnpm karyakarta issue attachment:download <attachment-id> [--out ./artifact.txt]
pnpm karyakarta issue attachment:delete <attachment-id>
pnpm karyakarta issue label:list --company-id <company-id>
pnpm karyakarta issue label:create --company-id <company-id> --name bug --color '#ff0000'
pnpm karyakarta issue label:delete <label-id>
pnpm karyakarta issue feedback:votes <issue-id>
pnpm karyakarta issue feedback:vote <issue-id> --payload-json '{"targetType":"issue_comment","targetId":"...","vote":"up"}'
```

## Project Commands

```sh
pnpm karyakarta project list --company-id <company-id>
pnpm karyakarta project get <project-id-or-shortname> [--company-id <company-id>]
pnpm karyakarta project create --company-id <company-id> --name "Launch Site" [--goal-ids <id1,id2>] [--lead-agent-id <id>]
pnpm karyakarta project update <project-id-or-shortname> [--status in_progress] [--company-id <company-id>]
pnpm karyakarta project delete <project-id-or-shortname> --yes [--company-id <company-id>]
```

Advanced project fields accept JSON:

```sh
pnpm karyakarta project create --company-id <company-id> --name "Ops" --env-json '{"OPENAI_API_KEY":{"kind":"secret","secretName":"openai-api-key"}}'
pnpm karyakarta project update <project-id> --execution-workspace-policy-json '{"enabled":true,"defaultMode":"shared_workspace"}'
```

## Goal Commands

```sh
pnpm karyakarta goal list --company-id <company-id>
pnpm karyakarta goal get <goal-id>
pnpm karyakarta goal create --company-id <company-id> --title "Grow revenue" [--level company] [--status active]
pnpm karyakarta goal update <goal-id> [--title "..."] [--status achieved]
pnpm karyakarta goal delete <goal-id> --yes
```

## Agent Commands

```sh
pnpm karyakarta agent list --company-id <company-id>
pnpm karyakarta agent get <agent-id>
pnpm karyakarta agent create --company-id <company-id> --payload-json '{"name":"Builder","adapterType":"codex_local"}'
pnpm karyakarta agent hire --company-id <company-id> --payload-json '{...}'
pnpm karyakarta agent update <agent-id> --payload-json '{"title":"Senior Builder"}'
pnpm karyakarta agent delete <agent-id> --yes
pnpm karyakarta agent me
pnpm karyakarta agent inbox
pnpm karyakarta agent inbox-mine --user-id <board-user-id>
pnpm karyakarta agent wake <agent-id-or-shortname> [--company-id <company-id>] [--reason "..."] [--payload '{"issueId":"..."}']
pnpm karyakarta agent pause <agent-id>
pnpm karyakarta agent resume <agent-id>
pnpm karyakarta agent approve <agent-id>
pnpm karyakarta agent terminate <agent-id>
pnpm karyakarta agent heartbeat:invoke <agent-id>
pnpm karyakarta agent claude-login <agent-id>
pnpm karyakarta agent local-cli <agent-id-or-shortname> --company-id <company-id>
```

Agent configuration and runtime endpoints:

```sh
pnpm karyakarta agent permissions:update <agent-id> --payload-json '{"canCreateAgents":true,"canCreateSkills":true,"canAssignTasks":true}'
pnpm karyakarta agent configuration <agent-id>
pnpm karyakarta agent config-revisions <agent-id>
pnpm karyakarta agent config-revision:get <agent-id> <revision-id>
pnpm karyakarta agent config-revision:rollback <agent-id> <revision-id>
pnpm karyakarta agent runtime-state <agent-id>
pnpm karyakarta agent runtime-state:reset-session <agent-id> [--task-key <key>]
pnpm karyakarta agent task-sessions <agent-id>
pnpm karyakarta agent skills <agent-id>
pnpm karyakarta agent skills:sync <agent-id> --desired-skills karyakarta,github --mode add
pnpm karyakarta agent instructions-path:update <agent-id> --payload-json '{"path":"/path/to/AGENTS.md"}'
pnpm karyakarta agent instructions-bundle <agent-id>
pnpm karyakarta agent instructions-bundle:update <agent-id> --payload-json '{"mode":"managed"}'
pnpm karyakarta agent instructions-file:get <agent-id> --path AGENTS.md
pnpm karyakarta agent instructions-file:put <agent-id> --path AGENTS.md --content-file ./AGENTS.md
pnpm karyakarta agent instructions-file:delete <agent-id> --path AGENTS.md
```

Agent config, instructions, skills, project env, environment, secret, and workspace edits affect the next run. Active runs finish with the config they started with. When a saved session, reused workspace, or sandbox lease no longer matches the effective next-run config, Karyakarta may start fresh execution and records non-sensitive freshness categories in run result JSON and workspace operation logs.

`agent local-cli` is the quickest way to run local Claude/Codex manually as a Karyakarta agent:

- creates a new long-lived agent API key
- installs missing Karyakarta skills into `~/.codex/skills` and `~/.claude/skills`
- prints `export ...` lines for `KARYAKARTA_API_URL`, `KARYAKARTA_COMPANY_ID`, `KARYAKARTA_AGENT_ID`, and `KARYAKARTA_API_KEY`

Example for shortname-based local setup:

```sh
pnpm karyakarta agent local-cli codexcoder --company-id <company-id>
pnpm karyakarta agent local-cli claudecoder --company-id <company-id>
```

## Token Commands

Agent API keys are scoped to one company and one agent. Plaintext tokens are printed once at creation.

```sh
pnpm karyakarta token agent create --company-id <company-id> --agent <agent-id-or-name> --name external-worker
pnpm karyakarta token agent list --company-id <company-id> --agent <agent-id-or-name>
pnpm karyakarta token agent revoke --company-id <company-id> --agent <agent-id-or-name> <key-id>
```

Named board API keys use the board authorization model, support revocation and expiration metadata, and are audited server-side.

```sh
pnpm karyakarta token board create --company-id <company-id> --name external-admin
pnpm karyakarta token board create --name short-lived --ttl-days 7
pnpm karyakarta token board list
pnpm karyakarta token board revoke <key-id>
```

## Run Commands

`karyakarta run` without a subcommand still bootstraps and starts a local Karyakarta instance. The subcommands below inspect and control API heartbeat runs.

```sh
pnpm karyakarta run list --company-id <company-id> [--agent-id <agent-id>] [--limit 50]
pnpm karyakarta run live --company-id <company-id> [--limit 50] [--min-count 0]
pnpm karyakarta run get <run-id>
pnpm karyakarta run events <run-id> [--after-seq 0] [--limit 200]
pnpm karyakarta run log <run-id> [--offset 0] [--limit-bytes 16384] [--text]
pnpm karyakarta run cancel <run-id>
pnpm karyakarta run issues <run-id>
pnpm karyakarta run workspace-operations <run-id>
pnpm karyakarta run workspace-log <operation-id> [--offset 0] [--limit-bytes 16384] [--text]
pnpm karyakarta run watchdog-decision <run-id> --decision continue [--reason "..."]
```

## Routine Commands

`karyakarta routines disable-all` remains the local maintenance command. The singular `routine` group maps to the REST API.

```sh
pnpm karyakarta routine list --company-id <company-id> [--project-id <project-id>]
pnpm karyakarta routine create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta routine get <routine-id>
pnpm karyakarta routine update <routine-id> --payload-json '{...}'
pnpm karyakarta routine revisions <routine-id>
pnpm karyakarta routine revision:restore <routine-id> <revision-id>
pnpm karyakarta routine runs <routine-id> [--limit 50]
pnpm karyakarta routine run <routine-id> [--payload-json '{...}']
pnpm karyakarta routine trigger:create <routine-id> --payload-json '{...}'
pnpm karyakarta routine trigger:update <trigger-id> --payload-json '{...}'
pnpm karyakarta routine trigger:delete <trigger-id>
pnpm karyakarta routine trigger:rotate-secret <trigger-id>
pnpm karyakarta routine trigger:fire <public-id> [--payload-json '{...}']
```

## Prompt Handoff

Prompt handoff creates Karyakarta work. It does not create a chat session.

```sh
pnpm karyakarta agent-prompt <agent-name-or-id> <agent-api-key> "Prompt here"
pnpm karyakarta agent prompt --agent <agent-name-or-id> --api-key-env KARYAKARTA_API_KEY "Prompt here"
pnpm karyakarta agent prompt --profile my-agent "Prompt here"
pnpm karyakarta board prompt --company-id <company-id> --agent <agent-name-or-id> "Prompt here"
```

By default the command creates a `todo` issue assigned to the target agent and wakes the agent. Use `--issue <issue-id>` to add a comment to existing work, and `--no-wake` to skip the wakeup.

## Skills Commands

`karyakarta skills` covers three distinct operations:

1. **Company install** — adds or updates a row in `company_skills` for the
   whole company. This is what `skills install`, `skills import`, `skills create`,
   and `skills scan-projects` do.
2. **Agent attach** — merges an agent's *desired* company skill set with an
   explicit `add`, `remove`, or `replace` mode (`skills agent sync`/`clear`).
   This is a desired-state operation on the agent's adapter config; it does not
   change the company library.
3. **Adapter runtime sync** — the adapter reconciles the desired skill set
   with files on disk and reports an `AgentSkillSnapshot` (`skills agent list`).
   `skills agent sync` triggers this automatically after updating desired state.

Required Karyakarta runtime skills (heartbeat, etc.) remain server-enforced and
are added on top of whatever the desired set names.

Company skill mutations (`skills install`, `skills import`, `skills create`, and
`skills scan-projects`) are open to same-company actors by default. Missing
`skills:create` grants and `canCreateSkills` settings do not deny these commands;
only an explicit company skill policy restriction does. Core safety and company
boundary checks still apply, and `agents:create` remains required when a command
also creates agents.

### Catalog (app-shipped skills)

The Karyakarta app ships a curated catalog under `@karyakarta/skills-catalog`.
Browse and inspect commands never mutate company state; `install` adds a catalog
skill to the company library.

```sh
pnpm karyakarta skills browse [--kind bundled|optional] [--category <slug>] [--query <text>]
pnpm karyakarta skills search "<text>" [--kind bundled|optional] [--category <slug>]
pnpm karyakarta skills inspect <catalog-id-or-key-or-slug>
pnpm karyakarta skills install <catalog-id-or-key-or-slug> [--as <slug>] [--force] --company-id <company-id>
```

Catalog semantics:

- **Bundled** skills live in `packages/skills-catalog/catalog/bundled/<category>/<slug>`
  and are recommended defaults for most companies. They use canonical key
  `karyakarta/bundled/<category>/<slug>`.
- **Optional** skills live in `packages/skills-catalog/catalog/optional/<category>/<slug>`
  and are role-specific or domain-specific (browser, AWS ops, etc.). Same key
  shape with `optional` in place of `bundled`.
- `skills install` materializes the catalog files into a company-managed skill
  directory and records provenance (`catalogId`, `catalogKey`, `packageVersion`,
  `originHash`, …) so future updates and audit decisions stay consistent.
- `--as <slug>` overrides the company skill slug. `--force` may replace a
  same-key catalog-managed skill but never bypasses hard validation or hard-stop
  audit findings.

Examples:

```sh
pnpm karyakarta skills browse --kind bundled --company-id <company-id>
pnpm karyakarta skills search "pull request" --kind bundled
pnpm karyakarta skills inspect github-pr-workflow
pnpm karyakarta skills install github-pr-workflow --company-id <company-id>
pnpm karyakarta skills install karyakarta:optional:browser:agent-browser --company-id <company-id>
```

External GitHub, skills.sh, local-path, and URL sources still go through
`skills import`; catalog commands are for the app-shipped catalog only.

### Company library

```sh
pnpm karyakarta skills list --company-id <company-id>
pnpm karyakarta skills show <skill-id-or-key-or-slug> --company-id <company-id>
pnpm karyakarta skills file <skill-id-or-key-or-slug> [--path SKILL.md] --company-id <company-id>
pnpm karyakarta skills import <source> --company-id <company-id>
pnpm karyakarta skills create --name "Review PRs" [--slug review-prs] [--description "..."] [--body-file SKILL.md] --company-id <company-id>
pnpm karyakarta skills scan-projects [--project-id <id>...] [--workspace-id <id>...] --company-id <company-id>
pnpm karyakarta skills check [skill-id-or-key-or-slug] --company-id <company-id>
pnpm karyakarta skills update <skill-id-or-key-or-slug> [--force] --company-id <company-id>
pnpm karyakarta skills update --all [--force] --company-id <company-id>
pnpm karyakarta skills audit [skill-id-or-key-or-slug] --company-id <company-id>
pnpm karyakarta skills reset <skill-id-or-key-or-slug> [--yes] [--force] --company-id <company-id>
pnpm karyakarta skills remove <skill-id-or-key-or-slug> --yes --company-id <company-id>
```

`skills import <source>` accepts a skills.sh URL, the equivalent
`<owner>/<repo>/<skill>` shorthand, a GitHub URL, a local path, or an
`npx skills add …` command. See `references/company-skills.md` in the agent
skill bundle for the source-type table.

`skills check`, `skills update`, `skills audit`, and `skills reset` are the
maintenance loop for catalog-installed skills:

- `check` reports whether each skill's installed bytes match its pinned origin
  (`hasUpdate`, `installedHash`, `originHash`, `updateHoldReason`,
  `auditVerdict`).
- `update` installs the pinned update through the existing install-update API.
  `--all` checks every company skill and updates only those with
  `hasUpdate=true`. `--force` discards local-modification or soft-audit holds;
  hard-stop audit findings still block the update.
- `audit` re-scans installed bytes and reports findings without executing
  anything.
- `reset` reinstalls a catalog-managed skill from its pinned origin, discarding
  local edits. Prompts in a TTY; requires `--yes` for non-interactive use.

### Agent attach

```sh
pnpm karyakarta skills agent list <agent-id-or-shortname> --company-id <company-id>
pnpm karyakarta skills agent sync <agent-id-or-shortname> --skill <skill-id-or-key-or-slug> [--skill <skill-id-or-key-or-slug>...] --mode <add|remove|replace> --company-id <company-id>
pnpm karyakarta skills agent clear <agent-id-or-shortname> --yes --company-id <company-id>
```

`skills agent sync` requires a merge mode and returns the resulting adapter
`AgentSkillSnapshot`. `add` preserves all unnamed assignments, `remove` deletes
only named assignments, and `replace` destructively overwrites the complete
non-required desired skill set.
`skills agent clear` sends an empty desired list. Required Karyakarta skills are
still enforced by the server in both cases.

### Notes

- Skill references accept company skill `id`, canonical `key`, or unique
  `slug`; catalog references accept catalog `id`, `key`, or unique `slug`.
- `skills file` prints raw file content in human mode so it can be piped.
- `skills create --body-file -` reads the skill markdown body from stdin.
- `skills remove`, `skills reset`, and `skills agent clear` prompt in a TTY and
  require `--yes` in non-interactive use.
- `--json` prints the raw API result for each command.

## Teams Commands

`karyakarta teams` works with the app-shipped team catalog in
`@karyakarta/teams-catalog`. Browse, search, inspect, and file reads do not
change company state. `preview` runs the company import planner, and `install`
imports the catalog team into an existing company.

```sh
pnpm karyakarta teams browse [--kind bundled|optional] [--category <slug>] [--query <text>]
pnpm karyakarta teams search "<text>" [--kind bundled|optional] [--category <slug>]
pnpm karyakarta teams inspect <catalog-id-or-key-or-slug> [--file TEAM.md]
pnpm karyakarta teams preview <catalog-id-or-key-or-slug> --company-id <company-id>
pnpm karyakarta teams install <catalog-id-or-key-or-slug> --company-id <company-id>
```

Preview/install options:

- Under agent authentication, use `karyakarta company list --json`,
  `karyakarta company current --json`, or `KARYAKARTA_COMPANY_ID` to select the
  target company. `company list` falls back to the scoped current company when
  board-wide listing is forbidden. `teams install` creates agents and therefore
  requires board authentication, an `agents:create` grant, or an agent with
  explicit `canCreateAgents` permission.
- `--request-approval-on-forbidden` turns a 403 install denial into a linked
  board approval request instead of a raw failed command; use
  `--approval-issue-id <id>` to attach it to a specific issue. During Karyakarta
  task runs with `KARYAKARTA_TASK_ID` set, this fallback is automatic so
  agent-run walkthroughs leave a pending approval path instead of a raw 403.
- `--target-manager-agent-id <id>` or `--target-manager-slug <slug>` reparents
  catalog root agents under an existing manager.
- `--agent <slug>` and `--selected-file <path>` narrow the import.
- `--collision-strategy rename|skip|replace` controls name/key collisions.
- `--allow-external-sources`, `--allow-unpinned-optional-sources`, and
  `--allow-local-path-sources` explicitly opt into higher-trust source policy.
  Local-path sources are development-only and stay blocked unless that flag is
  passed.

## Secrets Commands

```sh
pnpm karyakarta secrets list --company-id <company-id>
pnpm karyakarta secrets declarations --company-id <company-id> [--include agents,projects] [--kind secret]
pnpm karyakarta secrets create --company-id <company-id> --name anthropic-api-key --value-env ANTHROPIC_API_KEY
pnpm karyakarta secrets link --company-id <company-id> --name prod-stripe-key --provider aws_secrets_manager --external-ref <provider-ref>
pnpm karyakarta secrets doctor --company-id <company-id>
pnpm karyakarta secrets provider-configs --company-id <company-id>
pnpm karyakarta secrets provider-config:create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta secrets provider-config:discovery-preview --company-id <company-id> --payload-json '{...}'
pnpm karyakarta secrets provider-config:get <config-id>
pnpm karyakarta secrets provider-config:update <config-id> --payload-json '{...}'
pnpm karyakarta secrets provider-config:default <config-id>
pnpm karyakarta secrets provider-config:health <config-id>
pnpm karyakarta secrets provider-config:delete <config-id>
pnpm karyakarta secrets remote-import:preview --company-id <company-id> --payload-json '{...}'
pnpm karyakarta secrets remote-import --company-id <company-id> --payload-json '{...}'
pnpm karyakarta secrets migrate-inline-env --company-id <company-id> [--apply]
```

Secret listing and declarations never print secret values. `create` accepts
`--value-env` so shell history does not capture the value. `link` records
provider-owned references without copying the secret value into Karyakarta.
For AWS-backed secrets, `secrets doctor` reports missing non-secret provider
env and the expected AWS SDK runtime credential source; do not store AWS
bootstrap credentials in Karyakarta secrets.

Per-company provider vaults (multiple vault instances per provider, default
vault selection, coming-soon GCP/Vault) can be configured from the board UI under
`Company Settings → Secrets → Provider vaults` or through the provider-config CLI
commands above. See the
[secrets deploy guide](../docs/deploy/secrets.md#provider-vaults) and
[API reference](../docs/api/secrets.md#provider-vaults) for the contract.

## Approval Commands

```sh
pnpm karyakarta approval list --company-id <company-id> [--status pending]
pnpm karyakarta approval get <approval-id>
pnpm karyakarta approval create --company-id <company-id> --type hire_agent --payload '{"name":"..."}' [--issue-ids <id1,id2>]
pnpm karyakarta approval approve <approval-id> [--decision-note "..."]
pnpm karyakarta approval reject <approval-id> [--decision-note "..."]
pnpm karyakarta approval request-revision <approval-id> [--decision-note "..."]
pnpm karyakarta approval resubmit <approval-id> [--payload '{"...":"..."}']
pnpm karyakarta approval comment <approval-id> --body "..."
```

## Activity Commands

```sh
pnpm karyakarta activity list --company-id <company-id> [--agent-id <agent-id>] [--entity-type issue] [--entity-id <id>]
pnpm karyakarta activity create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta activity issue <issue-id>
```

## Dashboard Commands

```sh
pnpm karyakarta dashboard get --company-id <company-id>
```

## Org And Agent Config Commands

```sh
pnpm karyakarta whoami
pnpm karyakarta openapi
pnpm karyakarta org get --company-id <company-id>
pnpm karyakarta org svg --company-id <company-id> [--out org.svg]
pnpm karyakarta org png --company-id <company-id> [--out org.png]
pnpm karyakarta agent-config list --company-id <company-id>
```

## Access, Profile, And Instance Commands

```sh
pnpm karyakarta profile session
pnpm karyakarta profile get
pnpm karyakarta profile update --payload-json '{...}'
pnpm karyakarta profile company-user <user-slug> --company-id <company-id>
pnpm karyakarta invite list --company-id <company-id>
pnpm karyakarta invite create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta invite revoke <invite-id>
pnpm karyakarta invite show <token>
pnpm karyakarta invite accept <token> [--payload-json '{...}']
pnpm karyakarta invite onboarding:text <token>
pnpm karyakarta join list --company-id <company-id> [--status pending_approval]
pnpm karyakarta join approve <request-id> --company-id <company-id>
pnpm karyakarta join reject <request-id> --company-id <company-id>
pnpm karyakarta join claim-key <request-id> --claim-secret <secret>
pnpm karyakarta member list --company-id <company-id>
pnpm karyakarta member update <member-id> --company-id <company-id> --payload-json '{...}'
pnpm karyakarta member role-and-grants <member-id> --company-id <company-id> --payload-json '{...}'
pnpm karyakarta member permissions <member-id> --company-id <company-id> --payload-json '{...}'
pnpm karyakarta member archive <member-id> --company-id <company-id> [--payload-json '{...}']
pnpm karyakarta admin user list [--query <text>]
pnpm karyakarta admin user promote <user-id>
pnpm karyakarta admin user demote <user-id>
pnpm karyakarta admin user company-access <user-id>
pnpm karyakarta admin user company-access:update <user-id> --payload-json '{...}'
```

CLI auth challenge endpoints are also exposed for tooling that needs the raw challenge lifecycle:

```sh
pnpm karyakarta auth challenge create --payload-json '{...}'
KARYAKARTA_CHALLENGE_SECRET=<challenge-secret> pnpm karyakarta auth challenge get <challenge-id> --token-env KARYAKARTA_CHALLENGE_SECRET
KARYAKARTA_CHALLENGE_SECRET=<challenge-secret> pnpm karyakarta auth challenge approve <challenge-id> --token-env KARYAKARTA_CHALLENGE_SECRET
KARYAKARTA_CHALLENGE_SECRET=<challenge-secret> pnpm karyakarta auth challenge cancel <challenge-id> --token-env KARYAKARTA_CHALLENGE_SECRET
pnpm karyakarta auth revoke-current
```

`--token <challenge-secret>` is still supported for compatibility, but `--token-env` avoids putting challenge secrets in shell history or process arguments.

## Instance Settings Commands

```sh
pnpm karyakarta instance scheduler-heartbeats
pnpm karyakarta instance settings:general
pnpm karyakarta instance settings:general:update --payload-json '{...}'
pnpm karyakarta instance settings:experimental
pnpm karyakarta instance settings:experimental:update --payload-json '{...}'
pnpm karyakarta instance database-backup
```

Experimental features are opt-in and are provided without compatibility guarantees. They may break, change, or be removed at any time. Use them at your own risk.

```sh
pnpm karyakarta sidebar preferences
pnpm karyakarta sidebar preferences:update --payload-json '{...}'
pnpm karyakarta sidebar project-preferences --company-id <company-id>
pnpm karyakarta sidebar project-preferences:update --company-id <company-id> --payload-json '{...}'
pnpm karyakarta sidebar badges --company-id <company-id>
pnpm karyakarta inbox dismissals --company-id <company-id>
pnpm karyakarta inbox dismiss --company-id <company-id> --payload-json '{"itemKey":"run:<run-id>"}'
pnpm karyakarta board-claim show <token>
pnpm karyakarta board-claim claim <token> [--payload-json '{...}']
pnpm karyakarta openclaw invite-prompt --company-id <company-id> --payload-json '{...}'
pnpm karyakarta available-skill list
pnpm karyakarta available-skill index
pnpm karyakarta available-skill get <skill-name>
pnpm karyakarta llm agent-configuration
pnpm karyakarta llm agent-configuration:adapter <adapter-type>
pnpm karyakarta llm agent-icons
```

Hermes gateway uses the generic invite/join commands above rather than
`openclaw invite-prompt`. Create an agent invite, read
`invite onboarding:text`, submit a join request with
`adapterType: "hermes_gateway"` and `agentDefaultsPayload.apiBaseUrl` /
`agentDefaultsPayload.apiKey`, then approve and claim the key with the `join`
commands. See [HERMES_GATEWAY_ONBOARDING.md](./HERMES_GATEWAY_ONBOARDING.md).

## Adapter, Asset, And Skill Commands

```sh
pnpm karyakarta adapter list
pnpm karyakarta adapter install --payload-json '{"packageName":"@scope/adapter","version":"1.2.3"}'
pnpm karyakarta adapter get <adapter-type>
pnpm karyakarta adapter update <adapter-type> --payload-json '{"disabled":true}'
pnpm karyakarta adapter override <adapter-type> --payload-json '{"paused":true}'
pnpm karyakarta adapter reload <adapter-type>
pnpm karyakarta adapter reinstall <adapter-type>
pnpm karyakarta adapter delete <adapter-type>
pnpm karyakarta adapter config-schema <adapter-type>
pnpm karyakarta adapter ui-parser <adapter-type>
pnpm karyakarta adapter models <adapter-type> --company-id <company-id> [--refresh] [--environment-id <id>]
pnpm karyakarta adapter model-profiles <adapter-type> --company-id <company-id>
pnpm karyakarta adapter detect-model <adapter-type> --company-id <company-id>
pnpm karyakarta adapter test-environment <adapter-type> --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm karyakarta asset image:upload --company-id <company-id> --file ./image.png [--namespace docs] [--alt "..."]
pnpm karyakarta asset logo:upload --company-id <company-id> --file ./logo.svg
pnpm karyakarta asset content <asset-id> --out ./asset.bin
```

```sh
pnpm karyakarta skill list --company-id <company-id>
pnpm karyakarta skill get <skill-id> --company-id <company-id>
pnpm karyakarta skill file <skill-id> --company-id <company-id> [--path SKILL.md]
pnpm karyakarta skill create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta skill file:update <skill-id> --company-id <company-id> --payload-json '{...}'
pnpm karyakarta skill import --company-id <company-id> --payload-json '{"source":"github:owner/repo/path"}'
pnpm karyakarta skill scan-projects --company-id <company-id> --payload-json '{...}'
pnpm karyakarta skill update-status <skill-id> --company-id <company-id>
pnpm karyakarta skill install-update <skill-id> --company-id <company-id>
pnpm karyakarta skill delete <skill-id> --company-id <company-id>
```

## Cost, Finance, And Budget Commands

```sh
pnpm karyakarta cost summary --company-id <company-id>
pnpm karyakarta cost by-agent --company-id <company-id>
pnpm karyakarta cost by-agent-model --company-id <company-id>
pnpm karyakarta cost by-provider --company-id <company-id>
pnpm karyakarta cost by-biller --company-id <company-id>
pnpm karyakarta cost by-project --company-id <company-id>
pnpm karyakarta cost window-spend --company-id <company-id>
pnpm karyakarta cost quota-windows --company-id <company-id>
pnpm karyakarta cost issue <issue-id>
pnpm karyakarta cost event:create --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm karyakarta finance event:create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta finance events --company-id <company-id>
pnpm karyakarta finance summary --company-id <company-id>
pnpm karyakarta finance by-biller --company-id <company-id>
pnpm karyakarta finance by-kind --company-id <company-id>
pnpm karyakarta budget overview --company-id <company-id>
pnpm karyakarta budget policy:upsert --company-id <company-id> --payload-json '{...}'
pnpm karyakarta budget company:update --company-id <company-id> --payload-json '{...}'
pnpm karyakarta budget agent:update <agent-id> --payload-json '{...}'
pnpm karyakarta budget incident:resolve <incident-id> --company-id <company-id> [--payload-json '{...}']
```

## Workspace And Environment Commands

```sh
pnpm karyakarta workspace list --company-id <company-id>
pnpm karyakarta workspace get <execution-workspace-id>
pnpm karyakarta workspace close-readiness <execution-workspace-id>
pnpm karyakarta workspace operations <execution-workspace-id>
pnpm karyakarta workspace update <execution-workspace-id> --payload-json '{...}'
pnpm karyakarta workspace runtime-service <execution-workspace-id> start --payload-json '{...}'
pnpm karyakarta workspace runtime-command <execution-workspace-id> run --payload-json '{...}'
```

```sh
pnpm karyakarta environment list --company-id <company-id>
pnpm karyakarta environment capabilities --company-id <company-id>
pnpm karyakarta environment create --company-id <company-id> --payload-json '{...}'
pnpm karyakarta environment get <environment-id>
pnpm karyakarta environment leases <environment-id>
pnpm karyakarta environment lease <lease-id>
pnpm karyakarta environment update <environment-id> --payload-json '{...}'
pnpm karyakarta environment delete <environment-id>
pnpm karyakarta environment probe <environment-id>
pnpm karyakarta environment probe-config --company-id <company-id> --payload-json '{...}'
```

```sh
pnpm karyakarta project-workspace list <project-id>
pnpm karyakarta project-workspace create <project-id> --payload-json '{...}'
pnpm karyakarta project-workspace update <project-id> <workspace-id> --payload-json '{...}'
pnpm karyakarta project-workspace delete <project-id> <workspace-id>
pnpm karyakarta project-workspace runtime-service <project-id> <workspace-id> restart --payload-json '{...}'
pnpm karyakarta project-workspace runtime-command <project-id> <workspace-id> run --payload-json '{...}'
```

## Plugin Commands

Existing plugin lifecycle commands remain available: `plugin init`, `list`, `install`, `uninstall`, `enable`, `disable`, `inspect`, and `examples`.

```sh
pnpm karyakarta plugin ui-contributions
pnpm karyakarta plugin tools
pnpm karyakarta plugin tool:execute --payload-json '{...}'
pnpm karyakarta plugin health <plugin-id>
pnpm karyakarta plugin logs <plugin-id>
pnpm karyakarta plugin upgrade <plugin-id>
pnpm karyakarta plugin config <plugin-id> --company-id <company-id>
pnpm karyakarta plugin config:set <plugin-id> --company-id <company-id> --payload-json '{"configJson":{...}}'
pnpm karyakarta plugin config:test <plugin-id> --company-id <company-id> --payload-json '{"configJson":{...}}'
pnpm karyakarta plugin jobs <plugin-id>
pnpm karyakarta plugin job:runs <plugin-id> <job-id>
pnpm karyakarta plugin job:trigger <plugin-id> <job-id> [--payload-json '{...}']
pnpm karyakarta plugin webhook <plugin-id> <endpoint-key> [--payload-json '{...}']
pnpm karyakarta plugin dashboard <plugin-id>
pnpm karyakarta plugin bridge:data <plugin-id> --payload-json '{...}'
pnpm karyakarta plugin bridge:action <plugin-id> --payload-json '{...}'
pnpm karyakarta plugin bridge:stream <plugin-id> <channel> [--duration-ms 10000]
pnpm karyakarta plugin data <plugin-id> <key> --payload-json '{...}'
pnpm karyakarta plugin action <plugin-id> <key> --payload-json '{...}'
pnpm karyakarta plugin local-folders <plugin-id> --company-id <company-id>
pnpm karyakarta plugin local-folder:status <plugin-id> <folder-key> --company-id <company-id>
pnpm karyakarta plugin local-folder:validate <plugin-id> <folder-key> --company-id <company-id> [--payload-json '{...}']
pnpm karyakarta plugin local-folder:set <plugin-id> <folder-key> --company-id <company-id> --payload-json '{...}'
```

Feedback traces can be fetched directly by ID when automating export workflows:

```sh
pnpm karyakarta feedback trace <trace-id>
pnpm karyakarta feedback bundle <trace-id>
```

## Heartbeat Command

`heartbeat run` now also supports context/api-key options and uses the shared client stack:

```sh
pnpm karyakarta heartbeat run --agent-id <agent-id> [--api-base http://localhost:3100] [--api-key <token>]
```

## Local Storage Defaults

Local Karyakarta data lives under the selected instance root. `KARYAKARTA_HOME` chooses the home directory and `KARYAKARTA_INSTANCE_ID` chooses the instance.

```text
~/.karyakarta/                                     # KARYAKARTA_HOME
└── instances/
    └── default/                                  # instance root (KARYAKARTA_INSTANCE_ID)
        ├── config.json                           # runtime config
        ├── .env                                  # instance env file
        ├── db/                                   # embedded PostgreSQL data
        ├── data/
        │   ├── storage/                          # local_disk uploads
        │   └── backups/                          # automatic DB backups
        ├── logs/
        ├── secrets/
        │   └── master.key                        # local_encrypted master key
        ├── workspaces/                           # default agent workspaces
        ├── projects/                             # project execution workspaces
        ├── companies/                            # per-company adapter homes (e.g. codex-home)
        └── codex-home/                           # per-instance codex home (when not company-scoped)
```

Default paths for the canonical install:

- config: `~/.karyakarta/instances/default/config.json`
- embedded db: `~/.karyakarta/instances/default/db`
- logs: `~/.karyakarta/instances/default/logs`
- storage: `~/.karyakarta/instances/default/data/storage`
- secrets key: `~/.karyakarta/instances/default/secrets/master.key`

Override base home or instance with env vars:

```sh
KARYAKARTA_HOME=/custom/home KARYAKARTA_INSTANCE_ID=dev pnpm karyakarta run
```

## Storage Configuration

Configure storage provider and settings:

```sh
pnpm karyakarta configure --section storage
```

Supported providers:

- `local_disk` (default; local single-user installs)
- `s3` (S3-compatible object storage)
