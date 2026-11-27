# Stage 6 — Sediment

Question: are erosion losses settled with real consequences?

## Design intent

`lat.md/crops.md#Soil` says erosion and P/K runoff are priced; `lat.md/land-water.md#Drainage` names `waterwaySedimentLossKgHa`.

## What works (source-verified)

- `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa(input)` (`:601-619`) returns `round(min(5000, rainMm * slopePct * 2 * (1 - waterwayFraction*condition)))`, with `waterwayCondition` defaulting to 1. `#waterwaySedimentLossForField` (`:626-641`) folds conveyance share and rounds to 0.01 kg/ha.
- A blowout reduces `waterwayCondition` to 70% (`applyTileBlowout:567`), so the live sediment path (`observe-views.ts:2246`) reports a higher loss until repair; `agronomy.ts:1016` also calls `waterwaySedimentLossKgHa` for managed fields.
- `src/farmbench/engine/observe-views.ts:2246,2274` publishes the loss and an enabling tool (`install_tile`/`repair_tile`), so the agent sees the erosion consequence of a blown drain.

## What is broken / missing for an AI agent

- `waterwaySedimentLossKgHa` is a pure calculator with **no ledger posting**; kg/ha lost is not converted to a cash cost or NAV soil-quality debit in the blowout path. `scoring.ts#environmentalQualityBreakdown` prices soil N/compaction/stone but not sediment kg (`scoring.ts:349-354`), so the sediment number is advisory despite the prompt's "settled with real consequences" question.
- `repairTileBlowout` does not restore `waterwayCondition` (stage 3), so published sediment loss remains elevated after repair.

## How to fix

- Price sediment into the existing soil-quality NAV component or a `losses` posting using a published cents/kg rate, and restore `waterwayCondition` on repair.
