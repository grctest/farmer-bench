# Stage 1 — Orientation

The agent needs lot moisture, dockage and defect flags in observation before booking a haul. `buildObservation` now exposes a saleable-lot slice with grade, moisture, mycotoxin risk and wet-holding hours, but no dockage amount, inspection result or elevator-sale opportunity. The agent must discover `settle_elevator` and the `inspect` flag out of band.

## What works

- `buildObservation` (`engine/observe.ts:1179-1249`) attaches `sales` from `buildSalesObservationSlices` (`observe.ts:1249`; `observe-views.ts:310-377,1971`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `saleableLots` (`:320-376`) reports `grade`, `moisturePct`, `testWeightLbPerBu`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `wetHoldingLimitHours`, `moistureDiscountCents`, `projectedMoisturePct`, `crackedGrainPct` is not included but `grade` and moisture are, plus `enablingTool:'sell_spot'`.
- `get_inventory` and `get_detailed_nav`/lot NAV lines expose lot facts and book value (`tools/registry/observe.ts`, `tools/registry/observability.ts`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- `docs/reference/scripted-year-baseline.json:125-143` proves `settle_elevator` is callable and settles cash on seed 1.

## What is broken or missing for an AI agent

- No `dockagePct`/`dockageCents`, `inspectionRecommended`, `crackedGrainPct`, `binMixingRisk` or `elevatorOpportunity` field in `Observation` (grep of `observe-views.ts:320-376` shows only grade/moisture/mycotoxin/wet-hours). (F-04)
- The only enabling tool on a saleable lot is `sell_spot`; no `settle_elevator` or `haul_load` prerequisite is advertised. (F-04)
- `PROFIT_OPPORTUNITIES` has no elevator-ticket entry, so the agent cannot discover the strategy from its prompt. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `schedule_haul_booking` is in the fallback schema but no tool registers it, so an agent following that name gets no handler. (F-06)

## How to fix

1. Add `dockagePct`, `crackedGrainPct`, `inspectionRecommended`, `binMixingRisk` and an elevator-sale opportunity with `tool:'settle_elevator'`, `enablingTool:'haul_load'` and `inspect:true` hint.
2. Register `schedule_haul_booking` as an alias of `schedule_delivery` or remove its fallback entry.
3. Surface the `NOT_AT_ELEVATOR` prerequisite as an observation alert while a haul work order is proposed/queued.

## Evidence

`observe.ts:1179-1249`; `observe-views.ts:310-377`; `tools/input-schema-fallbacks.json`; `docs/reference/scripted-year-baseline.json:125-143`. Fixed-seed probe unavailable (EIO); no runtime observation payload captured.
