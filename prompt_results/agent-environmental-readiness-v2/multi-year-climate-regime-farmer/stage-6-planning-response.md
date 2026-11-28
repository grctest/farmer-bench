# Stage 6 — Planning response: does crop/date choice change with the regime and show in yield?

Purpose: trace the regime into crop development. **Verdict: agronomy forwards the season shift; the stand day advance drops it.**

## Design intent

`lat.md/crops.md#Crop development`:19 and `#Yield and harvest`:27; `lat.md/weather.md#Climate regimes`:37-41.

## Source verification

- `agronomy.ts:693-701,883-890` passes `climate?.regime?.growingSeasonShiftDays ?? 0` into `gddForDay`, so planning-time GDD reflects the regime `[source-verified]`.
- `phenology.ts:533-539` `advanceStandDay` calls `gddForDay` without any shift argument; the newer `advanceStandDayWithClimate` (`:1018-1045`) accepts chilling/photoperiod but not the season shift and has no callers (M6) `[source-verified]`.
- `phenology.ts:412-429` `effectiveGddForDay` can scale thermal time by `growingSeasonShiftDays`, but only callers that pass it benefit `[source-verified]`.

## What works

Planting-window calculations and planning helpers are regime-sensitive; a heat year's +10 day shift reaches those decisions.

## What is broken or missing for an AI agent

- **M6:** the nightly stand advance ignores the shift, so the yield trajectory can diverge from the plan the agent made from regime-aware GDD `[source-verified]`.

## How to fix

Thread `growingSeasonShiftDays` through `advanceStandDay`/`advanceStandDayWithClimate` and pass the persisted `state.climate.regime.growingSeasonShiftDays` from every caller. See `findings-and-fixes.md` M6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
