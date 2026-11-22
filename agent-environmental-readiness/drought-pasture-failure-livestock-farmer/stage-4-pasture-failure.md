# Stage 4 — Pasture failure

The persona expects declared drought to wither pasture, cut grazing growth and shrink the feed supply. This stage checks `isPastureGrowingSeason`, `paddockGrowthKgHa`, `pastureGrowthKgHa` and their production callers.

## What works

- **Both section-4 growth helpers exist and are pure, bounded functions.** `isPastureGrowingSeason(cropYearDay)` is a validated Mar–Oct calendar gate (`src/farmbench/engine/grazing.ts:125-137`). `paddockGrowthKgHa({cropYearDay, rainMm, nitrogenKgHa, ceilingKgHa})` returns 0 outside that season, otherwise `min(ceiling/30, 45*min(rain/25, 0.4+N/100))` (`grazing.ts:143-162`). `pastureGrowthKgHa(rainMm, nitrogenKgHa, stage)` returns `45 * stageFactor * min(min(1,rain/25), min(1,0.4+N/100))` with stage factors peak=1, early=0.6, late=0.4, dormant=0 (`src/farmbench/engine/housing-grazing.ts:56-72`). [[lat.md/livestock-systems#Housing and grazing]]
- **A production caller for `pastureGrowthKgHa` exists.** `createLivestockSystem` regrows `field.forageKgHa` at Night for fields with `pastureAcres > 0`, using live `runWx.precipMm`, soil nitrogen and a day-bucketed stage (`src/farmbench/engine/livestock.ts:358-381`).
- **The paddock path is wired through cover crops.** `restPaddockGrowth` calls `paddockGrowthKgHa` (`grazing.ts:274-323,326`), and `grazeCoverCrop` in `src/farmbench/engine/intercropping.ts:210` calls `restPaddockGrowth` after a grazing bout. The optional intercropping seam therefore has a live paddock growth/rest loop with `PADDOCK_REST_DAYS_REQUIRED` and ceiling recovery.
- **Stocking-pressure mortality is live in the tick.** `livestock-tick.ts` imports `stockingDensityAuHa`, `overstockingConditionPenalty` and `overstockingMortalityUplift` (`livestock-tick.ts:31-39`) and uses them to compute `grazingPenalty`/`grazingMortality` (`livestock-tick.ts:572-597`), which feed condition and the mortality rate at `livestock-tick.ts:803-819`. The "believed-unused" banner at `housing-grazing.ts:2-7` is stale for these three helpers.

## What is broken or missing for an agent

- **Declared drought never withers pasture.** The drought flag is used in `livestock-tick.ts` only at line 802 for water demand. The two regrowth functions take raw `rainMm` (`livestock.ts:373`, `grazing.ts:159`) and a static calendar season (`grazing.ts:125-137,158`). `runWx` comes from `weatherForRunDay` (`livestock.ts:333-339`), not the drought-modified ET path in `agronomy.ts:585,695-696,741,843`. So a declared drought event does **not** reduce forage supply, does **not** zero rainfall, and does **not** shorten the growing season. The persona's central "withering feed supply" mechanic is absent.
- **Every field-level pasture path is unreachable in a standard run.** `field.pastureAcres` is optional (`src/farmbench/engine/state/field-state.ts:81`) and has **no writer** in `src/` or any catalog JSON. The nightly regrowth branch (`livestock.ts:365-380`) and the grazing-consumption/stocking block (`livestock-tick.ts:539-597`: find a field with `pastureAcres>0 && forageKgHa>0`, debit `forageKgHa` by consumed kg/ha) therefore never execute. `grazingPenalty`/`grazingMortality` are always 0 because `pastureAcres` reduces to 0 (`livestock-tick.ts:572-597`). Only the optional `intercropping` cover-crop seam (`grazeCoverCrop`, `intercropping.ts:221-344`) can deliver grazing feed, and it is a separate crop-decision enterprise outside this persona's scope.
- **No agent-facing pasture/forage signal.** `FieldObservation` has no `pastureAcres` or `forageKgHa` (`observe.ts:677-707`), so even if the code were reachable the agent could not see withering pasture.
- **Static stage bucketing.** `livestock.ts:359-364` hard-codes `early` (<day 150), `peak` (<260), `late` otherwise, independent of actual stand state or weather.

## Fix

Wire the drought flag into both regrowth functions (e.g. multiply `rainMm` by zero or apply a `droughtForageFactor` when `isEventActive(...,'drought')`) and pass a drought-adjusted weather value into `pastureGrowthKgHa` at `livestock.ts:372-376`. Make `pastureAcres` real: write it in the opening scenario / a `lease_pasture`/pasture-assignment tool and add a test that a field with pasture acres gains and loses `forageKgHa` across Night ticks. Replace the static day-bucket stage with the field's actual growth stage. Expose `pastureAcres`, `forageKgHa` and a `pastureWithering` alert in `FieldObservation`. Delete or update the stale dead-code banner at `housing-grazing.ts:2-7`.

See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02.
