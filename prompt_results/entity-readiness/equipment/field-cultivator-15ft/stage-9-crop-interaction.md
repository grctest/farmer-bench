# Stage 9: Interaction with the crop enterprise it serves — Field cultivator (15 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `field_cultivator_15ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 4.6 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,200,000¢ new / 630,000¢ used / 27,000¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | Work-order tool publishes `till`; completion handlers are `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1208; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2633` | source-verified |
| Reachable | No-till/trafficability and input gates run before the order; bound machine and operator are required. | `src/farmbench/tools/registry-work-orders.ts:342-430; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids:98-103` | source-verified |
| Executed | Scheduler completes the order and calls the crop-operations/crop-completion settlement on the completion tick. | `src/farmbench/engine/scheduler/index.ts; src/farmbench/engine/tick.ts#runTick` | source-verified |
| Effective | `till` → seedbed/weed-seedbank/residue settlement; a later plant reads `seedbedPrepared`/`seedbedQuality` for the same year (`src/farmbench/engine/crop-completion.ts:925-938`). | `src/farmbench/engine/crop-operations.ts; src/farmbench/engine/crop-completion.ts` | source-verified |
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

- FIELD-T-01 (depth calibration seedbed only in the notice) — FIXED: `src/farmbench/engine/crop-operations.ts:110,1375-1389` multiplies `seedbedQuality` by 0.8 when `cultivator_depth` is overdue; `CULTIVATOR_DEPTH_UNCALIBRATED` is disclosure on top of a real seedbed/weed consequence.
- MULCH-BEFORE-TILL — FIXED/live: a mulch recorded before the last tillage earns +2.5% establishment on stubble crops (`src/farmbench/engine/crop-completion.ts:880-894,910-914`).
