# Stage 5 - Observable and recoverable

**Gate:** observations disclose state, prerequisites and the next enabling tool; rejections are specific and non-destructive; retry/recovery works.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Allowlist/blocklist published | `foremanAllowlist`, `foremanBlockedOperations` in observation (`src/farmbench/engine/observe-views.ts:4868-4872`) | source-verified |
| Specific rejection codes | `FOREMAN_NOT_AUTHORISED` (`delegation.ts:378`, `:860`; `worker-performance.ts:213`), `MANAGER_NOT_FOREMAN`, `MANAGER_EXHAUSTED`, `NOT_TASK_MANAGER`, `AUTONOMY_POLICY_BLOCKED` | source-verified |
| Codes are registered | `tool-codes.ts` registers `FOREMAN_NOT_AUTHORISED` (`:504`) | source-verified |
| Enabling tool given | delegation/performance handlers attach enabling-tool data (`src/farmbench/tools/registry/delegation.ts:106`; `labor-performance.ts:94-99`) | source-verified |
| Non-destructive refusals | handlers return the original state on refusal | source-verified |

## Trace

- Public tool/action: `get_org_chart`, `get_delegation_status`, `get_task_queue`, `get_worker_performance`.
- Registry entry: observe/delegation entries.
- Schema: read-only.
- Availability predicate: `'*'`.
- Handler: observation builders.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: read-only.
- Observation/alert: allowlist/blocklist, span, review backlog.
- Ledger/NAV settlement: none.
- Exact source symbols: `foremanAllowlist`, `foremanBlockedOperations`.
- Evidence class: source-verified.

## Assessment

Pass. The agent can see why spray/harvest is refused and what to do next (owner sign-off, grant policy, hire replacement).
