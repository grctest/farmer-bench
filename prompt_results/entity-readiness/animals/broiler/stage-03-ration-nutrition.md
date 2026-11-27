# Stage 3 — Ration and nutrition (broiler)

Intent: starter/grower/finisher phases, 0.11 kg feed + 0.22 L water, 7-day switch penalty, no free reload; flag planning-doc boundary drift.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Phase rations in catalog | source-verified | `animals.json broiler.feed = [broiler-starter, broiler-grower, broiler-finisher]`; `SPECIES_RATIONS.broiler:63-67`. |
| Operative boundaries | runtime-probed + source-verified | `BROILER_PHASES:112-116` = starter ≤21 d, grower ≤42 d, finisher after; `broilerPhaseForAge` (`:119-127`) → probe: 21=starter, 22=grower, 42=grower, 43=finisher. Comment at `:108-110` explicitly calls 0–14/14–28/28–63 "stale". |
| Switch penalty | source-verified | `rationSwitchPenalty:380` consumed by `livestock-husbandry.ts:372`, 7-day window. |
| Heat/water | runtime-probed | `heatIntakeFactor({tMaxC:35,relativeHumidityPct:80})=0.813`; `waterAvailable:false` subtracts 0.1 (`livestock-ration.ts:842`); live tick callers `livestock-tick.ts:236-237`. |
| Phase-correct scoring | source-verified/runtime-probed | `evaluateRation(species, fed, ageDays)` uses phase-correct single SKU when age supplied (`livestock-ration.ts:184-199`). |

## Drift (prompt-anticipated)
The 0–14/14–28/28–63 boundary in planning prose is **stale**; the shipped engine consumes 21/42. Record as High drift against any plan document that still advertises the old cut-offs; do not change the engine.

## Fix / regression
Correct the planning doc to 21/42 and surface `currentPhase` + `daysToNextPhase` in observation. +: day 22 requires grower; −: day 22 fed starter → completeness <1 and switch penalty.
