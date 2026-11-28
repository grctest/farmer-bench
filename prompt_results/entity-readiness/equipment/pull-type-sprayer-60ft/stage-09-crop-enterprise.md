# Stage 9: Interaction with the crop enterprise it serves — Pull-type sprayer (60 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `sprayer_pull_60ft`, sprayer, tier T1, operation(s) `spray`, 75 hp tractor, 18.3 m boom, 7 ac/h (published acres_per_hour), 7 days lead, 2,200,000¢ new / 1,155,000¢ used / 49,500¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | Work-order tool publishes `spray`; completion handlers are `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1208; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2633` | source-verified |
| Reachable | No-till/trafficability and input gates run before the order; bound machine and operator are required. | `src/farmbench/tools/registry-work-orders.ts:342-430; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids:98-103` | source-verified |
| Executed | Scheduler completes the order and calls the crop-operations/crop-completion settlement on the completion tick. | `src/farmbench/engine/scheduler/index.ts; src/farmbench/engine/tick.ts#runTick` | source-verified |
| Effective | `spray` → `applySprayWorkOrderCore` debits applied chemical and `sprayEfficacyForField` haircuts crop efficacy from the stamped overapply/overlap (`src/farmbench/engine/crop-operations.ts:552-580`, `src/farmbench/engine/agronomy-spray-efficacy.ts:5-34`). | `src/farmbench/engine/crop-operations.ts; src/farmbench/engine/crop-completion.ts` | source-verified |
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

- **PULL-S-02 (Medium, open):** Overlap waste is charged unconditionally, ignoring published RTK/guidance status — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- SPRAY-CALIBRATION-EFFICACY — FIXED: `sprayEfficacyForField` reads `overapplyPct`/`overlapPct` off the last completed spray order and haircuts efficacy by up to 50% (`src/farmbench/engine/agronomy-spray-efficacy.ts:5-34`); the `SPRAYER_UNCALIBRATED` notice is not the only result.
- SPRAY-INVENTORY-GATE — FIXED: label/PHI/REI/plant-back and pollinator gates are live in `src/farmbench/tools/registry-work-orders.ts:415-430,772-799,1733` and the spraying tool in `src/farmbench/tools/registry/field-work.ts`.
