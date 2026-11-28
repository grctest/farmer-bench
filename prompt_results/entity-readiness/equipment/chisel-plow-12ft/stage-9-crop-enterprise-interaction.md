# Stage 9: Interaction with the crop enterprise it serves — Chisel plow (12 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `chisel_plow_12ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 3.7 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,400,000¢ new / 735,000¢ used / 31,500¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | Work-order tool publishes `till`; completion handlers are `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1208; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2633` | source-verified |
| Reachable | No-till/trafficability and input gates run before the order; bound machine and operator are required. | `src/farmbench/tools/registry-work-orders.ts:342-430; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids:98-103` | source-verified |
| Executed | Scheduler completes the order and calls the crop-operations/crop-completion settlement on the completion tick. | `src/farmbench/engine/scheduler/index.ts; src/farmbench/engine/tick.ts#runTick` | source-verified |
| Effective | `till` → `applyFieldOperationCompletion` moves residue, compaction, weed seedbank and seedbed; a failed stand is removed so a replant can follow (`src/farmbench/engine/crop-operations.ts:1341-1550`). | `src/farmbench/engine/crop-operations.ts; src/farmbench/engine/crop-completion.ts` | source-verified |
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

- CHISEL-T-01 (depth calibration coarsens seedbed only in the notice) — FIXED: `applyFieldOperationCompletion` now reads `calibrationOverdue('cultivator_depth', ...)` and multiplies `seedbedQuality` by `CULTIVATOR_DEPTH_SEEDBED_FACTOR` = 0.8 (`src/farmbench/engine/crop-operations.ts:110,1375-1389`). The fuel leg remains live via `cultivatorDepthFuelUpliftPct` (`src/farmbench/engine/calibration.ts:371-397`).
- NO-TILL-REFUSAL — FIXED/live: `TILLAGE_SYSTEM_CONFLICT` is raised at order creation (`src/farmbench/tools/registry-work-orders.ts:364-374`) and `assertTillageSystem` runs in `src/farmbench/engine/state/invariants-extra.ts:1829`.
