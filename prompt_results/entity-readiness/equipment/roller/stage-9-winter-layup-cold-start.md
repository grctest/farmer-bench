# Stage 9: Winter lay-up and cold start — Roller

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `roller`, roller, tier T1, operation(s) `roll`, 75 hp tractor, 6.1 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 700,000¢ new / 367,500¢ used / 15,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | Work-order tool publishes `roll`; completion handlers are `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1208; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2633` | source-verified |
| Reachable | No-till/trafficability and input gates run before the order; bound machine and operator are required. | `src/farmbench/tools/registry-work-orders.ts:342-430; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids:98-103` | source-verified |
| Executed | Scheduler completes the order and calls the crop-operations/crop-completion settlement on the completion tick. | `src/farmbench/engine/scheduler/index.ts; src/farmbench/engine/tick.ts#runTick` | source-verified |
| Effective | `roll` → single-use +2.5% establishment leg and crust-rain/loss recovery on the persisted stand (`src/farmbench/engine/crop-operations.ts:1640-1737`). | `src/farmbench/engine/crop-operations.ts; src/farmbench/engine/crop-completion.ts` | source-verified |
| Observable/recoverable | `buildObservation` and notices disclose before/after risk, window bounds and enabling tools. | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified |
| Settled/durable | Stands, residue, compaction and inventory persist through `runTick`; `assertStateInvariants` holds at commit. | `src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- ROLL-CRUST-LOOP — FIXED/live: a fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss, and `ROLL_PRE_PLANT`/`ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1640-1776`).
- ROLL-NO-CALIBRATION — FIXED/live: `calibrationKindsForMachine` maps `roller` (an unknown kind in the tables) to `[]`, so the roller accrues no fake planter/sprayer/combine/tyre overdue `src/farmbench/tools/registry/machinery-logistics.ts:83-102`.
