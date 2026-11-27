# Findings and fixes — drought-pasture-failure livestock farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — HIGH — Drought authority split: tick vs observation vs forage

`src/farmbench/engine/livestock.ts:354` reads only `isEventActive(state.events,'drought')`; `src/farmbench/engine/observe-views.ts:2213-2215` reads only `climateRegime?.kind === 'drought'`; `src/farmbench/engine/forage.ts:592-594` and `bees.ts:908-918` read event **or** regime (plus bee dry-streak). A declared drought event under a neutral regime therefore raises water demand and withers pasture while the agent's observation reports `droughtForageFactor = 1` ("no drought"); a regime-only drought does the reverse for livestock demand.
**Fix:** add `droughtActiveForState(state, clock)` in `src/farmbench/engine/events.ts` returning `isEventActive(...) || state.climate?.regime?.kind === 'drought'` and use it at all four sites, with the bee dry-streak override layered separately.

## F2 — MEDIUM — Water-shortfall notice ignores the 1.5× multiplier

`src/farmbench/engine/livestock-tick-helpers.ts:330` applies `× (drought ? 1.5 : 1)` to `waterNeedPerHead`, but `src/farmbench/engine/livestock-tick.ts:372` computes notice demand as `head × daily_water_l_per_head / 4` with no multiplier. A thirsty herd can show no `STOCK_WATER_*` warning.
**Fix:** inject `drought` into `herdHasTickReserves` and scale `waterNeedL` with the same shared helper.

## F3 — LOW — Disaster-aid validation errors lose structured reasons

`src/farmbench/tools/registry/disaster-aid.ts:148-169` catches any `RangeError` from `evaluateDisasterAid` and returns generic `VALIDATION_ERROR` with only `errorMessage`, hiding which day/c acres was invalid.
**Fix:** validate `lossDay`/`reportedDay` bounds in the tool before calling, and echo the field path in `data`.

## F4 — LOW — No realized drought mortality readout

Losses are posted but not attributed to drought in observation, so an agent cannot verify that preparation paid off.
**Fix:** add `droughtMortalityCents` and `droughtForageFactor` sourced from the F1 helper to the herd view.

## Working mechanics

`isEventActive` drought flag wired into the herd tick (`livestock.ts:354`); 1.5× water need (`livestock-tick-helpers.ts:330`); `isPastureGrowingSeason`/`paddockGrowthKgHa` 0.1× drought growth (`grazing.ts:133,151,108`); `reserveCoverageDays`/`conditionDrift`/`dailyMortality` (`livestock-reserves.ts`) with `settleMortality` integer head loss (`livestock-tick.ts:1195`); `FORAGE_DISASTER_EVENTS` + `evaluateDisasterAid` (`disaster-aid.ts:12,147`) and settled `claim_disaster_aid` with `file_acreage_report`/`enroll_insurance` enabling tools (`registry/disaster-aid.ts:43,205`).
