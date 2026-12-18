# Stage 6 — Planting calendar: right, too early, too late

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Window, slopes, 10 °C gate and day-170 deadline all published/reachable. |
| Reachable | pass | Planting work order available in the planting phase with seed inventory/cash. |
| Executed | pass | `plant_field`/work-order completion consumes the curves. |
| Effective | pass | Yield factor, crusting/stand loss, replant cost and coverage void move realised state. |
| Observable/recoverable | pass | Replant economics and deadlines published; late/void paths return specific codes. |
| Settled/durable | pass | Stand and cash survive tick/year; insurance uses the same calendar. |
| Repeatable/economical | pass (source) | Replant rebinds seed/labour/machine; second season works. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `plant_field`, planting work order, `get_crop_guide`, insurance prevented-planting | `tools/registry-work-order-planting.ts`, `registry/insurance.ts`, `observability.ts:1674` | source-verified |
| Registration/availability | phase/state predicates; seed inventory, trafficability, rotation interval | `tools/registry.ts:1054–1088`; `registry-work-order-planting.ts:367` | source-verified |
| Handler | `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, `soilTemperatureGate`, `finalPlantingCoverage` | `timing-curves.ts:175,214,1020`; `registry-work-order-planting.ts:395` | source-verified |
| Engine mutation | stand target population, crust loss, stand creation; replant produces a new stand | `crop-completion.ts:1025–1044,1896`; `registry-work-order-planting.ts:874,1840` | source-verified |
| Scheduler/Night caller | planting work orders scheduled/resumed by `scheduler/index.ts` | `engine/scheduler/index.ts:2689` | source-verified |
| Persisted state/invariants | stand, day, seed inventory persist; invariants per tick | `invariants.ts:127`; `tick.ts:117` | source-verified |
| Observation/alert | `predictedFloweringDay`, `replantRecommended`, `crustLossPct`, `soilTempC`, final planting note | `observability.ts:677–713,1828`; `observe-alerts.ts` | source-verified |
| Ledger/NAV settlement | seed/planting cost and replant economics posted via ledger | `ledger.ts:150`; `timing-curves.ts#replantEconomics:891` | source-verified |
| Exact symbols | `PLANTING_SLOPES`, `soilTemperatureGate`, `FINAL_PLANTING_DAYS`, `FINAL_PLANTING_VOID_FACTOR`, `finalPlantingCoverage` | `timing-curves.ts:39,119,214,960,970,982,1020,1033` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| May 15–Jun 20 window, optimum May 25–Jun 5 | `dry_bean.json:11–31`; `observability.ts:1692–1702` | committed-artifact + source-verified | pass |
| Optimum near late May/early June, steeper late loss slope | `timing-curves.ts#PLANTING_SLOPES.dry_bean:119`, `#plantingDateYieldFactor:175` | source-verified | pass |
| 10 °C soil gate live | `timing-curves.ts#soilTemperatureGate:214`; `crop-zones.ts:370`; `registry-work-order-planting.ts:367,886` | source-verified | pass |
| RMA final planting day 170 + void factor 0.7 | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.dry_bean:970`, `#FINAL_PLANTING_VOID_FACTOR:1033`; `crop-completion.ts:867` | source-verified | pass |
| Too-early cold soil → crusting/stand kill/replant cost | `timing-curves.ts#crustingEmergenceLossFraction:450`, `#replantTriggered:559`, `#replantEconomics:891`; `crop-completion.ts:874` | source-verified | pass |
| Replant work order rebinds seed/labour/machine | `tools/registry-work-order-planting.ts:874,1840`; `crop-completion.ts:1896` | source-verified | pass |
| Insurance prevented-planting uses same calendar | `tools/registry/insurance.ts:732–742,927` | source-verified | pass |

## Findings / resolved
No open findings. DB-07 (Low) records that `data.window.finalPlantingDay` is emitted only for sorghum while `data.cropGuide.finalPlantingDay` correctly reports 170 for dry bean — an internal inconsistency, not a missing deadline.
