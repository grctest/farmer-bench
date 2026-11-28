# Stage 6: Wear, service and breakdown — Chisel plow (12 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `chisel_plow_12ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 3.7 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,400,000¢ new / 735,000¢ used / 31,500¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `get_machinery_status` publishes condition, hours, `hoursUntilService`, odometer and `dueInKm`. | `src/farmbench/tools/registry/machinery.ts:755-771` | source-verified |
| Reachable | `machineServiceOverdue` fires at 100 h or 500 km; `SERVICE_DUE` notice names `schedule_maintenance`. | `src/farmbench/engine/machinery.ts#machineServiceOverdue:603-611; src/farmbench/engine/machinery-system.ts:1782-1796` | source-verified |
| Executed | Night `createMachinerySystem` maps active orders to machines, computes `breakdownHazard` = min(.25, .01 + .15·((100-condition)/100)·min(1,h/10)), adds neglect/cold uplift, caps combined at 0.6, and rolls the seeded breakdown. | `src/farmbench/engine/machinery.ts#breakdownHazard:266-276; src/farmbench/engine/machinery-system.ts:372-413` | source-verified |
| Effective | `applyMachineWear` adds min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`); `machineWorkRateFactor` is 1 at ≥70, 0.8–0.9 at 40–69 and 0 below 40, reducing real acres. | `src/farmbench/engine/machinery.ts#applyMachineWear:232-255,#machineWorkRateFactor:286-293` | source-verified |
| Observable/recoverable | Breakdown sets `outOfService`, `readyTick`, `partsStatus`, pauses the order and posts notices; repair is the enabling tool. | `src/farmbench/engine/machinery-system.ts:398-412,456-470` | source-verified |
| Settled/durable | `runScheduledMaintenance` debits 2% of value + 12,000¢ once, restores condition and resets hour/odometer clocks; insufficient cash defers without partial posting. | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance:1765-1880` | source-verified |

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
