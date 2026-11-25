# Stage 4 — Impact bands

**Reporting-only for the dome; real crop loss comes from temperature-driven calibrated curves.** The 5–10 %/day pollination band is published and readable, but agronomy does not use it — moderate heat is priced by a separate curve keyed to temperature, not to the event or its band.

## Design intent

`lat.md/events-markets.md#Events` describes calibrated impact bands; `lat.md/crops.md#Planting timing and weather losses` describes flowering heat; the persona asks whether magnitude bands map to real stress on development, flowering and yield.

## What works

- The dome band `cornPollinationLossPerDay [0.05,0.1]` is in `CALIBRATED_EXTREMES` (`calibrated-weather.ts:311-320`); `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` returns 0.075 (`:381-394`).
- `get_extreme_outlook` publishes that midpoint as `pollinationLossPerDayPct` (`registry/events.ts:133-137`), and `EVENT_MAGNITUDES.heat_dome = { low:0.7, high:1.3 }` (`events-breadth.ts:20`) is used by `eventMagnitude`.
- Actual crop heat loss is real and stage-specific: `floweringHeatYieldFactor` is called from the agronomy tick with a hot-day counter (`agronomy.ts:1022-1038,1204-1208`), using the same calibrated 35 °C corn threshold and 5–10 %/day loss (`timing-curves.ts#FLOWERING_HEAT_RULES:429-454`). So a dome's hot days do cut grain set — just not via the event's band.

## What is broken / missing for an AI agent

- `extremeSeverityMidpoint('heat_dome', ...)` has no production consumer in the crop sim; its callers are `registry/events.ts:134` (read tool) and `scripts/calibration-report.ts`. The band cannot be tuned to change yield.
- `EVENT_MAGNITUDES.heat_dome`/`eventMagnitude` are not passed into `dailyQualityProduct` or `advanceFieldCrop`; the dome's severity is not amplified in crop quality.
- `eventLossCents` (`events-breadth.ts:121-...`) is called only for fire repairs (`events.ts:363`) and non-crop machinery claims (`non-crop-insurance.ts:499`), so the dome's magnitude yields no direct loss estimate.
- The dome does not modify weather when active (`weather.ts` has no `heat_dome` reference); its multi-day duration only keeps a record/notice alive. Development and flowering stress depend entirely on the underlying temperatures that triggered it.

## How to fix

Make the band authoritative: when `isEventActive(..., 'heat_dome')` and the stand is at `flowering`, clamp the per-day grain-set loss to `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` (or a bounded range) inside `agronomy.ts:1022-1038`, accumulate a `domePollinationLossPct` into `cumulativeQuality`, and publish it in observation/harvest results. Route `eventMagnitude('heat_dome', ...)` into the same fold and add a seeded test that a mag-enabled dome reduces bushels versus a temperature-matched control.

Citations: [[lat.md/events-markets#Events]], [[lat.md/events-markets#Event magnitude and breadth]], [[lat.md/crops#Planting timing and weather losses]].
