# Stage 1 — Identity, role string and how the agent inhabits it

The owner is the synthetic id `W-owner`, the stable root of the org chart, with role `owner`; owner-only farms carry no labour record and no hired workers. The described reality "owner present in `WorkerState` with the owner band" is **not** present: the owner is deliberately outside `labour.workers` and its hours live in `wellbeing`.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Stable id | `ORG_OWNER_ID = 'W-owner'` `src/farmbench/engine/delegation.ts:33` | source-verified |
| Stable root | `orgChart` always emits the owner node first with `managerId` = itself (`delegation.ts:109-128`) | source-verified |
| Role string | owner node `role: 'owner'` (`delegation.ts:112-116`); no other node can carry it (only workers' own roles are copied) | source-verified |
| Opening state | default `buildOpeningState` defines no `labour` (`src/farmbench/engine/scenario.ts`); owner-only farms hit `state.labour === undefined` (`labor-system.ts:638-659`) | source-verified |
| Not a worker record | `assertOrgHierarchy` throws on any employed worker with id `W-owner` (`delegation.ts:146-153`), invoked from `invariants-extra.ts:664` | source-verified |
| Cannot create a second owner | `hire_worker` returns `WORKER_ID_RESERVED` for `W-owner` (`src/farmbench/tools/registry/labor.ts:325-333`); `promote_worker` rejects it (`788`); `fire_worker` never finds it (`1066-1081`) | source-verified |
| Unpriced | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` `labor.ts:479`; `ownerLaborCostCents` returns 0 `619-624`; `ownerWorkOutcome` cost 0 `627-635` | source-verified |
| Payroll skip | Night maps the owner branch first: `payAccruedCents: 0`, `lastSettledPayCents: ownerLaborCostCents(...)` = 0 (`labor-system.ts:709-720`) | source-verified |
| Wellbeing record | `extendedSystems.wellbeing` created by the opening scenario (`scenario.ts:797`) and advanced by `advanceOwnerWellbeingTick` (`labor-system.ts:396-430`) | source-verified |
| `workerAvailable` | `labor.ts:465-476` requires an employed `WorkerState`; the owner is never passed to it (no owner record) | source-verified |

## Trace

- Public action: every tool; owner identity appears in `get_org_chart`, `get_delegation_status`, `manage_workforce`, work-order activation and the `owner` observation.
- Registration/availability: owner-themed tools `src/farmbench/tools/registry/labor.ts`, `labor-payroll.ts`, `delegation.ts`; delegation tools are gated on an employed worker (`delegation.ts:20-23`).
- Handler/engine mutation: `upsertWorkerSeam` for reports; wellbeing for hours.
- Scheduler/Night: `advanceOwnerWellbeingTick` then `runNightDomainPasses` (`labor-system.ts:641-658`).
- Persisted state/invariants: `wellbeing`, `workerSeams`, org invariant `assertOrgHierarchy`.
- Observation/alert: `owner` block of `buildObservation` (`observe.ts:3944-3957`).
- Ledger/NAV: no owner wage.
- Evidence: source-verified.

## Findings

- **OWN-01 (Medium):** the owner is not represented as a `WorkerState`, so the contract's WorkerState-based checks (owner band, `workerAvailable`, injury/illness/time-off, per-operator shift seam, skill factor) do not apply. `assertOrgHierarchy` actively forbids such a record (`delegation.ts:146-153`).
- **OWN-06 (Low, shared with stages 6):** `settleWorkerPay` has no owner check of its own (`labor.ts:364-406`); the no-wage guarantee relies entirely on the Night loop's early branch (`labor-system.ts:709-720`).

## Verdict

**Partially functional.** Identity, root authority, role string, owner-only opening state and unpriced labour hold; the WorkerState representation the contract describes does not exist (OWN-01).
