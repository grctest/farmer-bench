# Stage 1 — Identity, role string, and reaching the foreman role

**Stage verdict:** Fully functional on technical reachability (source-verified). Economic/runtime confirmation is **Not verifiable** (no probe).

## What the stage must do

The role string must be exactly `foreman`; both `hire_worker(role:'foreman')` and `promote_worker` must produce it through real handlers that mutate `WorkerState`. `ORG_OWNER_ID` must remain the root of `orgChart`, the foreman a distinct non-owner node, and `FOREMAN_SPAN_OF_CONTROL = 5` the bound recorded when the foreman takes reports. The owner must not be promotable or fireable into a nonexistent state, and `workerAvailable` must recognize the foreman as live working capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Role string is exactly `foreman`; direct hire path creates a `WorkerState` with that role | `tools/registry/labor.ts:107-121` (`validRoles`), `:324-337` (`worker`) | source-verified |
| `promote_worker` promotes an employed hand to `foreman` by mapping `WorkerState` | `tools/registry/labor.ts:435-486` (`:464-468` role write) | source-verified |
| Promotion cannot target the owner or an already-foreman; no owner role is ever granted | `tools/registry/labor.ts:450-463`; only `'foreman'` is written at `:466` | source-verified |
| Firing keeps the worker record and sets `employed:false`; owner cannot be fired | `tools/registry/labor.ts:684-722` (`:700-706`) | source-verified |
| `ORG_OWNER_ID = 'W-owner'` is the org root; foreman is a separate employed node | `engine/delegation.ts:29`, `:93-112` | source-verified |
| `FOREMAN_SPAN_OF_CONTROL = 5` is the supervisor bound and is enforced | `engine/delegation.ts:35`, `:73-76`, `:130-158` | source-verified |
| `workerAvailable` gates employed/injury/fatigue/hours for any hand including foreman | `engine/labor.ts:191-198` | source-verified |
| Both tools are registered once, provider-visible, with workerId/role expressible | `tools/registry.ts:380-441,520-522,586-599`; `input-schema-fallbacks.json` `hire_worker`; `input-schema-fallbacks.ts:422-443,574-589` | source-verified |
| Runtime success of a hire/promote dispatcher call | none — no authorized probe | not re-probed |

## Full trace

**Public tool / action + exact schema.** `hire_worker` — domain `labor`, action `hire`, phase `M/A/E` (`tools/registry/labor.ts:94-98`); no hand-written schema, so the provider schema is the generated closed fallback (`tools/registry.ts:392-427`): `role`, `skill`, `hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `certifications`/`certs`, `reliabilityScore`, `workerId`/`worker_id`, `seasonPhase`, `index` (`input-schema-fallbacks.json` `hire_worker`). `promote_worker` — domain `labor`, action `promote`, phase `M/A/E` (`labor.ts:435-438`); generated fallback has no dedicated row, so `workerId`/`worker_id` are admitted via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-443,574-589`). Both `worker_id → workerId` aliases normalize at `tools/registry-types.ts:220,276-293`.

**Registration / availability predicate.** Single registration each; duplicate names throw at `tools/registry.ts:432-441`. `providerVisibleTools` hides only placeholders (`:519-522`); `exportToolSchemas` projects the same set (`:586-599`). `hire_worker` is gated by `externalLaborAllowed` (`labor.ts:98`; default true via `labour-management.ts:128-130`). `promote_worker` has no state predicate; its handler requires an already-employed non-owner hand (`labor.ts:444-463`). Delegation tools are hidden until the first hire via `available` predicates in `tools/registry/delegation.ts:33-34,63-64,137-138,164-165,195-196,222-223,250-252`; `hire_worker` itself stays visible so a solo farm can start.

**Handler.** `hireWorker` engine helper appends a worker (`labour-management.ts:21-26`); the real dispatcher handler builds and persists the `WorkerState` at `labor.ts:101-406` (headcount cap `:104-106`, role validation `:107-121`, wage/cert validation `:170-222`, seam upsert `:347-360`, ledger hire cost `:361-377`). `promote_worker` handler maps the worker role and returns `canSupervise:true` plus `enablingTool:'assign_report'` (`labor.ts:441-485`).

**Engine mutation.** `WorkerState` fields (`id`, `role:'foreman'`, `skill`, `hourlyWageCents`, `employed:true`, `certifications`, `hiredDay/hiredYearIndex`, `morale:75`) written at `labor.ts:324-337`; promotion rewrites only `role` at `:464-468`. No owner role is ever assigned by any tool.

**Scheduler / Night caller.** No scheduler caller for role assignment itself. The foreman becomes schedulable through `capacityResourcesForState` (`scheduler/capacity.ts:80-109`, `crew:1+employed` at `:101`) and `operatorQualifiedForOperation` (`scheduler/index.ts:239-307`). Night morale/fatigue/pay and capacity consume the same worker record (`labor-system.ts:623-1095`).

**Persisted state + invariants.** Worker list lives on `state.labour.workers` (`engine/labor.ts:59-72`). Hierarchy invariants: `assertOrgHierarchy` (`delegation.ts:130-158`) rejects self-management, unknown managers, non-foreman supervisors, over-span and cycles; called by `assertDelegationState` (`state/invariants-extra.ts:483-485`) from `assertStateInvariants` (`state/invariants.ts:89,104`) on every tick and snapshot read. `uniqueWorker` ids enforced by the `DUPLICATE_WORKER` guard (`labor.ts:338-342`) and the hub's id-collection uniqueness sweep (`invariants.ts:11`).

**Observation / alert.** `buildObservation` publishes role, skill, fatigue, certifications, managerId, morale and performance per employed hand (`observe.ts:733-752`, `observe-views.ts:1917-1935`, `observe.ts:1515-1518,1829-1837`). `get_org_chart` reports the standing tree (`tools/registry/delegation.ts:88-101`). A fresh no-crew farm gets `crewHint` pointing at `hire_worker` (`observe.ts:1752`; `labour-management.ts:133-144`).

**Ledger / NAV settlement.** Hiring posts `{labor debit, cash credit}` at the seeded hiring cost (`labor.ts:361-377`) and updates `finance.cashCents` (`:391-394`). `postLedgerEntry` is the balanced single writer (`engine/ledger.ts:132,214`); `assertLedgerBalanced` runs in the invariant hub (`invariants.ts:698`). NAV reads cash and payroll-related buckets through `computeDetailedNav` (`engine/scoring.ts:508,1302`). All `source-verified`; none `runtime-probed`.

**Exact source symbols.** `ORG_OWNER_ID` `engine/delegation.ts:29`; `FOREMAN_SPAN_OF_CONTROL` `:35`; `orgChart` `:93`; `assertOrgHierarchy` `:130`; `WorkerState` `engine/labor.ts:19`; `workerAvailable` `:191`; `hireWorker` `engine/labour-management.ts:21`; hire handler `tools/registry/labor.ts:101`; `promote_worker` handler `:441`; `TOOL_REGISTRY` `tools/registry.ts:380`; `normalizeToolArgKeys` `tools/registry-types.ts:276`.

## Gate detail

- **Exposed:** pass — one registry entry each, correct domain/phase, provider-visible generated schemas admit `role`/`workerId` and aliases.
- **Reachable:** pass — `hire_worker` visible in the opening state; `promote_worker` needs an existing hand, which the handler reports specifically.
- **Executed:** pass — dispatcher validation (`dispatcher.ts:1154-1179`) and normalization (`:1385-1389`) route to real state-mutating handlers.
- **Effective:** pass — `WorkerState.role === 'foreman'` persisted; `canSupervise` accepts it (`delegation.ts:51-59`).
- **Observable and recoverable:** pass — role in `readiness.crew` and `get_org_chart`; `DUPLICATE_WORKER`/`VALIDATION_ERROR` are specific and non-destructive.
- **Settled and durable:** pass — hire ledger balanced; role survives tick/year boundaries via persisted `labour.workers`.
- **Repeatable and economical:** technical pass; economic Not verifiable — hiring cost is catalog/seeded but no foreman-specific profit evidence exists and no probe was run.

## Findings touching this stage

None critical. FW-03 (High) touches the hire credential surface; see `findings-and-fixes.md`.
