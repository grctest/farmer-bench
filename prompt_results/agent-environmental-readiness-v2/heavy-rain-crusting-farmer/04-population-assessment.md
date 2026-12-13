# Stage 4 - Population assessment

Emerged plants versus the target population, the replant trigger, and whether
the trigger is surfaced and reachable before the stand is lost.

## What works

- `REPLANT_TRIGGERS` publishes threshold/target/deadline per crop (corn
  18,000/32,000 by Jan day 145; soybean 65,000/135,000 by 161; canola
  270,000/393,250 by 115; potato, sugar beet, oats, barley, pumpkin)
  (`src/farmbench/engine/timing-curves.ts:510-580`). `source-verified`.
- `replantTriggered` requires both a thin population and that the planting day
  is on or before the deadline (`src/farmbench/engine/timing-curves.ts:596-614`).
  `source-verified`.
- The agronomy tick recomputes `emergedPlants` from persisted population and
  the crust loss and sets `replantRecommended` on the stand
  (`src/farmbench/engine/crop-zones.ts:1886-1911`), projected to the field
  observation (`observe-views.ts:3241-3243`). `source-verified`.
- `get_replant_advice` accepts `fieldId` and optional `crop`, rejects unknown
  fields with `UNKNOWN_ID`, and reports `targetSource` = `planted` or
  `trigger_table` (`src/farmbench/tools/registry/observability.ts:2751-2814`).
  `source-verified`.
- Replant feasibility is computed from the current day and the stand's GDD
  target through `replantFeasibleForDay` (`observability.ts:2787-2790`), which
  shares `replantEconomics` with zone replanting
  (`src/farmbench/engine/crop-zones.ts:972-991`). `source-verified`.

## Gaps

- **The trigger ignores the current day.** `replantTriggered` is called with
  `janDayOfYearFromRunDay(stand.plantingDay)` (`crop-zones.ts:1906-1910`), so a
  stand planted before the deadline stays "triggered" after the deadline has
  passed. The advice tool ANDs the trigger with `replantFeasible`, but the
  stand flag (`stand.replantRecommended`) does not, and the planting tool
  trusts that flag (`src/farmbench/tools/registry-work-order-planting.ts:791-801`).
  `source-verified`.
- **The advice reads persisted rain, not live rain.**
  `get_replant_advice` derives `crustLossPct` from `stand.crustRain48hMm`
  (`observability.ts:2779-2782`), which is written by the agronomy pass, while
  the loss itself is computed from `field.rainMmLast24h + dayRainMm`. A morning
  heavy-rain event after the last Night pass is invisible until the next
  agronomy tick. This matches the prompt's remaining [Medium] caveat.
  `source-verified`.
- **Stale telemetry.** `withStandTelemetry` applies only defined fields
  (`crop-zones.ts:1817-1828`) and the agronomy patch only includes
  `crustLossPct`/`replantRecommended` when true/positive
  (`agronomy.ts:1915-1926`), so a later crust-break or roll recovery cannot
  clear the old flag. The roll operation does update the accumulator
  (`src/farmbench/engine/crop-operations.ts:2190-2248`) but not the
  `replantRecommended` flag. `source-verified`.

## Agent consequence

An agent can discover a thinned stand and a target, and it gets a clear
`REPLANT_REQUIRED` response from the planting tool. It cannot rely on the flag
being current, and it cannot distinguish "triggered and feasible" from
"triggered but too late" except by calling the advice tool or doing its own GDD
math.
