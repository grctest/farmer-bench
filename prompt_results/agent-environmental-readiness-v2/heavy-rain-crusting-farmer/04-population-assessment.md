# Stage 4 — Population assessment

Emerged plants versus target population, and whether the replant trigger is surfaced and reachable.

## What works

- `REPLANT_TRIGGERS` publishes per-crop threshold/target/deadline (`src/farmbench/engine/timing-curves.ts:522-580`): corn 18k vs 32k before DOY 145; soybean 65k vs 135k before DOY 161; oats/barley/canola/potato/sugar_beet also covered.
- `replantTriggered` compares emerged population against the threshold and the Jan-based planting day (`src/farmbench/engine/timing-curves.ts:597-614`). The agronomy tick converts run day with `janDayOfYearFromRunDay` (`src/farmbench/engine/crop-zones.ts:1610`), avoiding the former run-day/January-day bug.
- Alerts fire with enabling tools: `crop:replant:<field>` (high), `crop:crust:<field>` at ≥10 % loss, and a population-gap alert below 90 % of target (`src/farmbench/engine/observe-alerts.ts:1183-1213`).
- `get_replant_advice` returns crop, emerged/target, `crustLossPct`, `replantRecommended`, `replantFeasible` and the enabling tool `plant_field` (`src/farmbench/tools/registry/observability.ts:2679-2758`).

## What is broken or missing for an AI agent

- The tool ignores caller-supplied `plantingDay`/`rainMmLast48h` and echoes them in `ignoredArgs` (`src/farmbench/tools/registry/observability.ts:2701-2704`). That is correct anti-mint behaviour, but it means an agent cannot ask "what if I replant at day X" through this tool; it must rely on `replantFeasibleForDay` internals indirectly.
- `crustLossPct` falls back to recomputing from `stand.crustRain48hMm` when the persisted value is absent (`:2747-2748`), which is tick-fresh; but `get_field_status` still publishes the night-stale `rainMmLast48h`, so the two reads can disagree within a day. (Medium, F-3.)
- The persisted `replantRecommended` wins over `trigger && feasible` (`:2749-2750`), so a stale flag from a prior tick is not re-evaluated against current feasibility.

## What is live

The trigger is population- and deadline-based, reaches `replantRecommended` on the stand, and has both an alert and a dedicated read tool.
