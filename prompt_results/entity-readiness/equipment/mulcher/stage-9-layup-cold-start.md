# Stage 9: Winter lay-up and cold start — Mulcher

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `mulcher`, mulcher, tier T1, operation(s) `mulch + terminate_cover`, 75 hp tractor, 4.6 m, 8 ac/h (published acres_per_hour), 0 days (yard-immediate) lead, 1,200,000¢ new / 630,000¢ used / 27,000¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | Work-order tool publishes `mulch + terminate_cover`; completion handlers are `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1208; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2633` | source-verified |
| Reachable | No-till/trafficability and input gates run before the order; bound machine and operator are required. | `src/farmbench/tools/registry-work-orders.ts:342-430; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids:98-103` | source-verified |
| Executed | Scheduler completes the order and calls the crop-operations/crop-completion settlement on the completion tick. | `src/farmbench/engine/scheduler/index.ts; src/farmbench/engine/tick.ts#runTick` | source-verified |
| Effective | `terminate_cover` → `terminateIntercrop` biomass N/residue; `mulch` → residueFactor/compaction, with mulch-before-till bonus at planting (`src/farmbench/engine/crop-operations.ts:1232-1250,1577-1638`). | `src/farmbench/engine/crop-operations.ts; src/farmbench/engine/crop-completion.ts` | source-verified |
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

- **MULCHER-M-01 (Medium, open):** Mulcher calibration advertises a residue-incorporation debit with no settlement consumer — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- TERMINATE-COVER-LOOP — FIXED/live: `applyFieldOperationCompletion` calls `terminateIntercrop` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1232-1250`), and `intercropping.ts#terminateIntercrop` moves cover/biomass N state.
- MULCH-BONUS — FIXED/live: mulch before the latest tillage earns +2.5% establishment on stubble crops (`src/farmbench/engine/crop-completion.ts:880-894`).
