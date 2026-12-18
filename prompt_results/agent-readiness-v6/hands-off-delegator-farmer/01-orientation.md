# Stage 1 — Orientation

**Stage verdict: Fully functional.** All six orientation reads are singly registered, provider-visible, phase-appropriate and return state-derived truth. Reads do not imply a hierarchy the state lacks: `orgChart()` and `delegationView()` derive supervisors from employed workers and their persisted `managerId` seams, and the write-side delegation tools carry `available: (state) => state.labour?.workers.some(w => w.employed)`.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` (`F-001` 40 ac, `H-001` 60 layers, 10,000,000c cash, 5,000,000c operating line) / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation`. Provider key sets (schema introspection): `get_org_chart` = `{action, days, fromDay, limit, order_id, toDay, worker_id, yearIndex, zone_id, dry_run}`; `get_task_queue` = `{action, status, days, from_day, limit, ...}`; `get_delegation_status` = `{status, worker_id, cursor, limit, days, from_day, to_day, year_index, zone_id}`; `get_worker_performance` = `{worker_id, cursor, limit, days, ...}`; `get_action_capacity` in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (194); `get_observation` in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (316). All generated closed schemas (`src/farmbench/tools/registry.ts#fallbackInputSchema`, 435–465). |
| Registration / availability | `delegationToolEntries` (112–120.5), `laborPerformanceToolEntries` (49.54), `schedulerToolEntries`, `observeToolEntries`, all spread once into `TOOL_REGISTRY` (`registry.ts:130–213`). The only `get_delegation_status` registration is `delegation.ts:330`; `advancedSystemsToolEntries.filter(({tool}) => tool.name !== 'get_delegation_status')` (`registry.ts:207–209`) is a defensive de-dupe with no matching entry in `advanced-systems.ts` (grep: no match). Reads are `phase: '*'`; `get_delegation_status` is `readOnly: true`, domain `delegation`. |
| Handler | `delegation.ts#orgChart` (108–127), `#delegationView` (130–142), `labor-performance.ts#laborPerformanceToolEntries` `get_worker_performance` handler (118–149) → `workerPerformanceReport` (`worker-performance.ts:368–403`), `get_delegation_status` handler (`delegation.ts:337–371`). |
| Engine mutation | None — all six are reads. `get_worker_performance` additionally calls `failedReviewWithholdingCents` (`labor.ts:477–495`) as a pure read. |
| Scheduler / Night caller | None at call time; `get_action_capacity` projects `capacityResourcesForState` and `overheadReserveHoursForState` (`scheduler/capacity.ts`), the same authority dispatch books. |
| Persisted state / invariants | Reads `state.labour.workers`, `state.workerSeams`, `state.taskAssignments`, `state.delegation`, `state.extendedSystems`. Hierarchy shape is checked by `assertOrgHierarchy` (`delegation.ts:145–226`) via `assertStateInvariants`; task shape by `assertDelegationState` (`state/invariants-extra.ts:680–751`). |
| Observation / alert | `buildObservation` publishes `readiness.crew`, `readiness.delegationPolicies` and `reviewBacklog.criticalUnreviewed` (`observe.ts:4625–4649`); `delegationPolicyObservations` (`delegation.ts:521–576`) shares one authority with `nightAutoVerify` so the preview cannot promise a review the Night pass would not make. `get_worker_performance` returns `failedReviewTaskIds` plus `enablingTool: 'verify_task'` when a failed review exists (`labor-performance.ts:141–146`). |
| Ledger / NAV settlement | None (read-only). |
| Exact symbols / evidence class | `tools/registry/delegation.ts#delegationToolEntries`, `tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `engine/delegation.ts#orgChart/#delegationView`, `engine/worker-performance.ts#workerPerformanceReport`, `engine/observe.ts#buildObservation`, `tools/registry.ts#TOOL_REGISTRY/#exportToolSchemas`. **source-verified** (schema key sets from read-only `exportToolSchemas()` introspection). |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| Six orientation tools exist once each | `registry.ts:130–213`, `delegation.ts:120/136/330`, `labor-performance.ts:111`, `scheduler.ts:194`, `observe.ts:316` | source-verified |
| Write-side delegation tools hidden until a real hire | `delegation.ts:33–34, 73–74, 167–168, 194–195, 225–226, 252–253, 280–282`; `labor.ts:1120–1122` (`assign_task`) | source-verified |
| Reads never invent a supervisor | `delegation.ts#managerFor` (78–85) heals only to owner; `orgChart` iterates `employed` workers; `assertOrgHierarchy` rejects cycles/unknown/non-foreman/over-span | source-verified |
| Review backlog is disclosed | `observe.ts:4642–4649` emits `reviewBacklog` from `criticalUnreviewed` | source-verified |
| No runtime confirmation | no dispatcher/provider/test invocation | not re-probed |

**Finding raised in this stage:** none.
