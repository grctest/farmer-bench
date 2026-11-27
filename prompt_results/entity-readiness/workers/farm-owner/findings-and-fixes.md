# Findings and fixes — farm owner

Ranking: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

All findings are **source-verified** in current `src/` unless labelled. No runtime probe was executed. Counts: **Critical 1, High 3, Medium 1, Low 2**.

---

## FO-01 — Critical — `hire_worker` can create a second `W-owner`, corrupting the hierarchy and paying the owner a wage

`tools/registry/labor.ts:325` accepts caller-supplied `workerId`; the duplicate check at `:338-342` compares only hired workers. On the owner-only opening, `hire_worker({workerId: 'W-owner'})` inserts a `WorkerState` with `id === ORG_OWNER_ID` (`engine/delegation.ts:29`). `orgChart` then emits two owner-id nodes, `managerFor('W-owner')` returns itself (`engine/delegation.ts:63-70`), and `assertOrgHierarchy` throws `worker W-owner manages itself` (`:134-136`) at the next validated tick (`engine/facade.ts:305-311`). The fake hand also inflates `capacityResourcesForState` crew (`engine/scheduler/capacity.ts:84-102`) and receives a wage through `settleWorkerPay` (`engine/labor-system.ts:865-885`) — a cash expense attributed to the owner and a duplicate-owner identity.

**Fix:** in `tools/registry/labor.ts#laborToolEntries` → `hire_worker.invoke`, reject `workerId === ORG_OWNER_ID` (and reserve the `W-owner` id and `owner` role) with a specific `VALIDATION_ERROR` before constructing `worker`; change `:104`'s hard-coded `>= 10` to `OWNER_SPAN_OF_CONTROL`. Add a defensive rejection in `engine/delegation.ts#orgChart`/`assertOrgHierarchy` for any employed worker whose id equals `ORG_OWNER_ID`.

- Positive regression: hire `W-1` on a clean opening; `get_org_chart` shows exactly one owner node and the next nightly invariant check passes.
- Negative regression: `hire_worker({workerId:'W-owner'})` returns `VALIDATION_ERROR` with no state change; feeding a hand-crafted state with an employed `W-owner` worker to `assertOrgHierarchy` throws a named duplicate-owner error and `pay_payroll` cannot post a wage to it.

## FO-02 — High — `owner_operator` 12-hour cap and 1.5× overtime band are catalog-only, never consumed

`catalog/data/labour/labour.json:25` declares `max_hours_per_day: 12` and `overtime_multiplier: 1.5`; `catalog/schemas.ts:412-418` types them and `catalog/labour.ts:50-59` validates bounds. No engine or tool reads either value. Owner hours are clamped at 24 (`engine/labor-system.ts:307`, `:327`), the published budget is 10 (`engine/wellbeing-system.ts:12`), and scheduler exhaustion is `fatigue >= 90` (`engine/scheduler/index.ts:485-496`). There is no overtime band or cap rejection.

**Fix:** read the catalogue values into `engine/scheduler/capacity.ts#ownerHoursForState` and `engine/scheduler/index.ts#activateWorkOrder` (via `tools/registry-work-order-activation.ts:158-192`): reject bindings that would push `workedHoursToday` past `max_hours_per_day` with `OWNER_HOURS_EXCEEDED`, or enter an explicit `owner_operator` overtime band (extra fatigue/slip, no minted wage) priced from `overtime_multiplier`. Derive `updateWorkerDay`'s hard-coded 1.5 (`engine/labor-system.ts:739`) from the same catalog field.

- Positive regression: with 8 h used, binding another ≤4 h order succeeds and remains inside the band.
- Negative regression: a binding that would reach 13 h returns `OWNER_HOURS_EXCEEDED` (or an `OWNER_OVERTIME` result with the catalog multiplier applied) instead of silently progressing; no extra cash is created.

## FO-03 — High — owner work-outcome and zero-cost helpers are exported but unwired; retired/deceased flags never govern a run

`engine/labor.ts:200-237` defines `OWNER_LABOR_COST_CENTS_PER_HOUR`, `ownerLaborCostCents`, `ownerWorkOutcome` and `OwnerWorkOutcome` (with `retired`/`deceased`). Full-source search shows callers only in public barrels (`public/engine.ts:655,672,676`; `public/engine-operations.ts:58-60`). No settlement, scheduler or lifecycle path calls them. The zero-wage guarantee is therefore an omission artifact, and terminal outcome flags are inert.

**Fix:** either wire `ownerWorkOutcome(hours, lifecycle)` into `engine/labor-system.ts#advanceOwnerWellbeingTick` and `engine/scheduler/index.ts#operatorQualifiedForOperation` so retired/deceased zero owner hours and block binding (with `ownerLaborCostCents`/`OWNER_LABOR_COST_CENTS_PER_HOUR` as the single zero-cost authority used by settlement), or remove the helpers from the public surface and the implementation map if intentionally dead.

- Positive regression: active/ill owner binds work and `ownerWorkOutcome` returns the worked hours with `costCents: 0`; no wage line posts.
- Negative regression: a state with `ownerLifecycle.status === 'retired'` or `'deceased'` yields zero owner hours and `operatorQualifiedForOperation('W-owner', …) === false`; no ledger entry references owner labour.

## FO-04 — High — `ownerLifecycle` seam is unreachable, so illness, retirement and owner death cannot occur

`engine/owner-lifecycle.ts:177-184` no-ops when the seam is absent. Opening state sets only `extendedSystems.wellbeing` (`engine/scenario.ts:514-523`), and no tool writes `ownerLifecycle` (`plan_succession` at `tools/registry/operations.ts:553-608` records a plan only). Hence `recordOwnerIllness`, `retireOwner`, `recordOwnerDeath`, severe-injury illness escalation and `isRunOverByOwnerDeath` (`engine/facade.ts:312-317`) are unreachable. Retirement eligibility also needs `yearIndex >= 20` (`engine/owner-lifecycle.ts:214-224`), beyond the 365-day horizon.

**Fix:** seed `ownerLifecycle: createOwnerLifecycle()` in `engine/scenario.ts#buildStartingState`, and expose a bounded tool/action (or a Night escalation that does not require a pre-existing seam) for illness and death; alternatively remove the branch from the design map and code as explicitly out of scope. Reconcile the prompt's "terminal retired/deceased" framing with `lat.md/community-welfare.md:25-29` ("non-terminal retirement/illness").

- Positive regression: with the seam present, a seeded illness rolls at Night, decrements over 14–90 days and `isOwnerUnavailable` returns true while ill; recovery returns to active.
- Negative regression: `recordOwnerDeath` sets status `deceased` and `endPhase` short-circuits via `isRunOverByOwnerDeath` with balanced ledger and no cash mint; absent seam leaves standard runs byte-identical.

## FO-05 — Medium — default observation omits owner capacity/hours/fatigue on a healthy farm

`engine/observe.ts:1846-1880` adds the `owner` view only when `ownerInjury` or `ownerLifecycle` exists. The standard opening has neither, so `buildObservation` publishes no owner fatigue, hours, capacity multiplier or span usage. `get_owner_status`, `get_wellbeing_status` and `get_action_capacity` do publish them, so the state is recoverable but hidden behind an extra tool call.

**Fix:** in `engine/observe.ts#buildObservation`, always emit an `owner` view from `ownerStatusPayload(...)` plus `ownerHoursForState(state)` and `orgChart(state)[0].directReports.length`; gate only the recovery/alternatives extras on seam presence.

- Positive regression: opening observation shows `fatigue: 0`, `ownerHoursUsed: 0`, `ownerHoursBudget: 10`, `capacityMultiplier: 1`, `directReports: 0`.
- Negative regression: after a rolled injury, observation shows `condition: unavailable`, `blockedCapabilities`, `recoveryDaysRemaining` and the `rest_until_fit`/hire alternatives without any additional tool call.

## FO-06 — Low — probe-target drift: `rollInjury` has no owner branch

`engine/labor-system.ts#rollInjury` (`:109-167`) rolls injuries for hired `WorkerState` records only. The owner roll is an inline block in `advanceOwnerWellbeingTick` (`:316-367`) using `ownerInjuryProbability`. A probe that inspects only the named helper would wrongly conclude the owner cannot be injured.

**Fix:** extract the inline owner roll into a named `rollOwnerInjury(state, clock, hours, exposure, seed)` helper and call it from `advanceOwnerWellbeingTick`, so §4's probe target is authoritative; or update the implementation map to name the actual owner-roll symbol.

- Positive regression: owner with worked hours and a hazardous unguarded exposure rolls an `ownerInjury` seam with `cause`, `severity`, `recoveryDaysRemaining`.
- Negative regression: a rested owner with no exposure produces no injury event and no `OWNER_INJURY` notice.

## FO-07 — Low — owner exposure dedup collapses repeated same-tool hazards in one day

`runner/dispatcher.ts#ownerExposureForTool` (`:188`) builds ids as `EXPOSURE-<tool>-<year>-<day>` with no unique suffix; `engine/owner-exposure.ts#appendOwnerExposure` (`:64`) drops any event whose id already exists. Two unguarded calls to the same hazardous tool in one day collapse to one event, so `ownerExposureHazard` computes a lower `severityBoost` (`:129`) than the work performed warrants.

**Fix:** include a per-call unique suffix (e.g. `uniqueNoticeId` from `core/ids.ts` or a monotonic per-tool index) in the exposure id while retaining the existing idempotency-by-`callId` guard for retries.

- Positive regression: two distinct unguarded `spray_field` calls in one day produce two exposure events and `severityBoost === 2`.
- Negative regression: a retried call carrying the same `callId` does not add a second event (dispatcher idempotency still holds).
