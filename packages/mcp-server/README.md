# Karyakarta MCP Server

Model Context Protocol server for Karyakarta.

This package is a thin MCP wrapper over the existing Karyakarta REST API. It does
not talk to the database directly and it does not reimplement business logic.

## Authentication

The server reads its configuration from environment variables:

- `KARYAKARTA_API_URL` - Karyakarta base URL, for example `http://localhost:3100`
- `KARYAKARTA_API_KEY` - bearer token used for `/api` requests
- `KARYAKARTA_COMPANY_ID` - optional default company for company-scoped tools
- `KARYAKARTA_AGENT_ID` - optional default agent for checkout helpers
- `KARYAKARTA_RUN_ID` - optional run id forwarded on mutating requests

## Usage

```sh
npx -y @karyakarta/mcp-server
```

Or locally in this repo:

```sh
pnpm --filter @karyakarta/mcp-server build
node packages/mcp-server/dist/stdio.js
```

## Tool Surface

Read tools:

- `karyakartaMe`
- `karyakartaInboxLite`
- `karyakartaListAgents`
- `karyakartaGetAgent`
- `karyakartaListIssues`
- `karyakartaGetIssue`
- `karyakartaGetHeartbeatContext`
- `karyakartaListComments`
- `karyakartaGetComment`
- `karyakartaListIssueApprovals`
- `karyakartaListDocuments`
- `karyakartaGetDocument`
- `karyakartaListDocumentRevisions`
- `karyakartaListProjects`
- `karyakartaGetProject`
- `karyakartaGetIssueWorkspaceRuntime`
- `karyakartaWaitForIssueWorkspaceService`
- `karyakartaListGoals`
- `karyakartaGetGoal`
- `karyakartaListApprovals`
- `karyakartaGetApproval`
- `karyakartaGetApprovalIssues`
- `karyakartaListApprovalComments`

Write tools:

- `karyakartaCreateIssue`
- `karyakartaUpdateIssue`
- `karyakartaCheckoutIssue`
- `karyakartaReleaseIssue`
- `karyakartaAddComment`
- `karyakartaSuggestTasks`
- `karyakartaAskUserQuestions`
- `karyakartaRequestConfirmation`
- `karyakartaUpsertIssueDocument`
- `karyakartaRestoreIssueDocumentRevision`
- `karyakartaControlIssueWorkspaceServices`
- `karyakartaCreateApproval`
- `karyakartaLinkIssueApproval`
- `karyakartaUnlinkIssueApproval`
- `karyakartaApprovalDecision`
- `karyakartaAddApprovalComment`

Escape hatch:

- `karyakartaApiRequest`

`karyakartaApiRequest` is limited to paths under `/api` and JSON bodies. It is
meant for endpoints that do not yet have a dedicated MCP tool.
