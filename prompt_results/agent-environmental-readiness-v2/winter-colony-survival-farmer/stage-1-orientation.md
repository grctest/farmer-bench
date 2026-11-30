# Stage 1 — Orientation (winter-colony-survival farmer)

**Purpose.** Can the agent see colony strength, feed stores, queen status and mite load before winter?

## What works

`ApiaryObservation` (`observe.ts:1005-1046`) publishes `healthPct`, `population`, `queenStatus`, `feedEtaTicks`, `miteLevel`, `winterRisk`, `starvationTicks`, `syrupReserveKg`, `winterFeedDeficitKg`, `springSurvivors`, `splitReady` and `varroaSeasonFactor`; `projectApiaryBlocks` fills them (`observe-views.ts:2018-2071`). `deriveWinterRisk` bands feed/mites/survivors into low/medium/high (`bees.ts:262-273`). Alerts report feed ETA, queenless, mite load and starvation (`bees.ts:763-838`). `get_bee_treatment_guard` reports mite load and withdrawal (`tools/livestock/bees.ts:64-88`). `source-verified`; `lat.md/livestock.md#Apiary` and `lat.md/nutrient-herd-detail.md#Reserves and mortality`.

## What is broken / missing

**OPEN F37-04 (LOW) — feed reserve quantities absent from `get_apiary_quality`.** `foundation.ts:634-662` exposes `beeFeedTicksRemaining` ETA but not `syrupReserveKg`, `winterFeedDeficitKg` or `starvationTicks`, all of which `ApiaryObservation` carries. An agent reading the primary quality tool sees the ETA but not the reserve it derives from. `source-verified`.

## How to fix

Add `syrupReserveKg`, `winterFeedDeficitKg` and `starvationTicks` to the `apiaryQuality` row in `foundation.ts:634-662` from the `ApiaryState` fields.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Strength/feed/queen/mite visible in observation; feed quantities absent from quality tool. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
