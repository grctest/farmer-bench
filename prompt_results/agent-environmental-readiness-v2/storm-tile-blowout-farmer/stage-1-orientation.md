# Stage 1 — Orientation

Question: does the agent see tile condition, drainage capacity and sediment status before a storm?

## Design intent

`lat.md/land-water.md` and `lat.md/tool-catalog.md` define drainage-state observation and the enabling tools an agent needs to act on it.

## What works (source-verified)

- The observation surface publishes blowout probability, effective drainage coefficient and waterway sediment: `agronomy-field-weather.ts#settleFieldWeatherAndSoil` feeds `observe-views.ts` (~2246) through `waterwaySedimentLossForField` (`tile-drainage.ts:633-648`). `get_field_status` exposes drainage state and the `repair_tile` enabling tool (`tools/registry/infrastructure.ts:874`, `:885`).
- `lat.md/weather.md` provides the storm inputs (`precipMm`, `windMs`) that `drainage` observes.

## What is broken / missing for an AI agent

- No dedicated orientation gap remains at this stage; tile condition, outlet state and sediment kg/ha are observable. The residual issue is that the committed counterfactual (F-01) prices soil fertility rather than this state, so orientation is not rewarded in the published evidence.

## How to fix

Keep the observation surface; the fix belongs in the lens (F-01). Cite `[[lat.md/land-water.md]]` and `[[lat.md/tool-catalog.md]]` in the agent prompt cheat-sheet if visibility is still weak.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: The observation surface publishes blowout probability, effective drainage coefficient and waterway sediment: `agronomy-field-weather.ts#settleFieldWeatherAndSoil` feeds `observe-views.ts` (~2246) through `waterwaySedimentLossForField` (`tile-drainage.ts:633-648`). `get_field_status` exposes drainage state and the `repair_tile` enabling tool (`tools/registry/infrastructure.ts:874`, `:885`). Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
