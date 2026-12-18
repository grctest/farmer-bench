# Stage 2 — Foreman setup

**Stage verdict: Fully functional.** `hire_worker role=foreman` and `promote_worker` both produce an employed foreman; `assign_report` builds a bounded org tree with manager, span and cycle guards; an ordinary hand cannot become a supervisor via a caller label alone because `canSupervise` re-derives `role === 'foreman'` from persisted state, and `assertOrgHierarchy`/`assertStateInvariants` reject forged hierarchies.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `hire_worker` (provider keys include `role`, `worker_id`, `skill`, `hourly_wage_cents`, `dry_run`), `promote_worker` (keys `action`, `worker_id`, `task`, `verb`, `order_id`, `dry_run`), `assign_report` (keys `action`, `worker_id`, `manager_id`, `verb`, `dry_run`), `get_org_chart`. All from `exportToolSchemas()` introspection; `src/farmbench/tools/input-schema-fallbacks.json#tools.*`. |
| Registration / availability | `laborToolEntries` (`hire_worker`, `promote_worker`) and `delegationToolEntries` (`assign_report`, order 112) spread once into `TOOL_REGISTRY`. `assign_report.available = employed worker exists` (`delegation.ts:33–34`). `hire_worker` available in M/A/E. |
| Handler | `labor.ts#promote_worker` handler (766–805): rejects unknown/unemployed/owner/already-foreman, stamps `role: 'foreman'`. `delegation.ts#assignReport` (229–259): checks employed worker, `canSupervise(managerId)`, `supervisorAvailable`, span, then `upsertWorkerSeam` + `assertOrgHierarchy`. |
| Engine mutation | `upsertWorkerSeam` writes `workerSeams[].managerId`; `role` is on `labour.workers`. `canSupervise` (`delegation.ts:57–65`) accepts only `W-owner` or an **employed worker whose persisted role is foreman** — no caller label path. `spanFor`: owner 10 (`OWNER_SPAN_OF_CONTROL`), foreman 5 (`FOREMAN_SPAN_OF_CONTROL`, line 38). |
| Scheduler / Night caller | `orgChart` is consumed by `get_org_chart`, `delegationView`, observation `owner.spanUsed/spanLimit` (`observe.ts:4655–4662`) and `nightAutoVerify` manager lookup (`delegation.ts:480–491`). |
| Persisted state / invariants | `assertOrgHierarchy` (145–226) rejects duplicate owner, self-management, unknown/non-supervisor managers, over-span and cycles; called from `assertDelegationState` (`invariants-extra.ts:680–751`) via `assertStateInvariants` on Night close/snapshot. |
| Observation / alert | `get_org_chart` returns `nodes`; `get_delegation_status` returns `orgSupervisors` derived from the same `delegationView` helper (`delegation.ts:346–368`), so the two reads agree. `MANAGER_EXHAUSTED` returns `enablingTool: 'set_worker_schedule'` (`delegation.ts:58–60`). |
| Ledger / NAV settlement | Hiring wage ask/pricing is outside this stage's lens; no delegation-specific posting at org setup. |
| Exact symbols / evidence class | `tools/registry/labor.ts#laborToolEntries` (`promote_worker`, `hire_worker`), `tools/registry/delegation.ts#delegationToolEntries` (`assign_report`), `engine/delegation.ts#canSupervise/#supervisorAvailable/#managerFor/#spanFor/#orgChart/#assertOrgHierarchy/#assignReport`, `engine/worker-performance.ts` (role seam), `state/invariants-extra.ts#assertDelegationState`. **source-verified**. |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| `promote_worker` produces a foreman from an employed hand | `labor.ts:766–805` (role set to `foreman`, guards) | source-verified |
| `hire_worker` exposes `role` to providers | `input-schema-fallbacks.json#tools.hire_worker`; `exportToolSchemas()` key set | source-verified |
| Foreman authority is state-derived, not caller-labelled | `delegation.ts#canSupervise:57–65`; `assertOrgHierarchy:145–226` | source-verified |
| Span/cycle/manager guards have live callers | `assignReport:239–258` calls assert; `assertDelegationState:681` calls assert; hub runs on Night/snapshot (`simulation.md`) | source-verified |
| Exhausted/injured manager refused | `supervisorAvailable:68–74`; `workerAvailable` (`labor.ts:499–510`) | source-verified |
| No runtime confirmation | no dispatcher/provider/test invocation | not re-probed |

**Finding raised in this stage:** none. A caller cannot promote the synthetic `W-owner`, and an ordinary hand cannot supervise by label alone.
