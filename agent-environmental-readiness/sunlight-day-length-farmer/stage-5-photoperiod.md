# Stage 5 — Photoperiod

Does day length actually accelerate or delay flowering-stage transitions for sensitive crops? **It can only delay, for one crop, and even then only in short days.** A real astronomically-derived `dayLengthHours` exists and is wired through `photoperiodFactor` → `effectiveGddForDay` → stand GDD, but only inside the `winter_wheat` branch of `quarterlyCropGdd`; the factor is clamped so it reduces GDD below a 12 h critical day and is exactly 1 above it. There is no acceleration lever and no per-crop photoperiod configuration. [[lat.md/crops#Crop development]] [[lat.md/core-primitives#Calendar]]

## What works

- `dayLengthHours(dayOfYear, latitudeDeg)` (`src/farmbench/engine/agronomy.ts:422-437`) is a real solar-declination/astronomy calculation using latitude (validated to ±66.5°). `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:130`) supplies central-Iowa latitude on each tick (`:490`).
- `photoperiodFactor(dayLengthHours, criticalDayLengthHours, sensitivity)` (`src/farmbench/engine/phenology.ts:592-610`) returns `clamp(dayLength/critical, 0, 1+sensitivity)` — a genuine day-length response function with validation.
- `effectiveGddForDay` (`:636-663`) multiplies thermal GDD by `min(1, photoperiodFactor(...))` (`:654-661`); `quarterlyCropGdd` (`agronomy.ts:478-495`) calls it with `dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)`, `WINTER_WHEAT_CRITICAL_DAY_HOURS = 12` and `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5` (`agronomy.ts:132-136`). The resulting lower GDD flows to `stageForGdd`, so short days genuinely delay stage transitions for winter wheat. [[lat.md/crops#Crop development]]

## What is broken or missing for an AI agent

- **F-03 — photoperiod can only delay, never accelerate.** `photoperiodFactor` can return up to `1 + sensitivity` (up to 1.5), but `effectiveGddForDay` applies `Math.min(1, ...)` (`phenology.ts:654-661`). For winter wheat with a 12 h critical day: days longer than 12 h produce ratio >1, which is capped to 1 (no effect); only days shorter than 12 h produce <1 and slow development. The persona's goal of planting so flowering lands in *favourable long light* has no mechanism — long days cannot speed flowering.
- **F-02 — only winter wheat; no crop-level photoperiod data.** `quarterlyCropGdd` hardcodes the single crop id (`agronomy.ts:477`); no crop JSON carries photoperiod/critical-day metadata (grep over `catalog/data/crops/*.json` finds none), and `CropStand` has no photoperiod fields (`phenology.ts:26-58`). Soybean — a classic short-day-sensitive crop — gets plain thermal GDD and cannot respond to day length at all.
- **F-04/F-06 — daylight is unobservable.** Day length, critical day and the applied photoperiod multiplier never appear in `FieldObservation` (`observe.ts:173-190`), `buildObservation` alerts (`:885-1338`), or `get_climate` (`advanced-systems.ts:1614-1645`). The agent cannot verify or anticipate a photoperiod effect; there is no enabling tool.
- **F-08 — dead alternate entry point.** `advanceStandDayWithClimate` (`phenology.ts:666-716`), the only helper accepting photoperiod inputs from a `climate` object, has zero callers; `daylightResponseFactor` (`:615`) is an unused alias. Critical constants are provisional ([[lat.md/validity#Calibration and performance]]).

## How to fix

1. Decide the intended semantics and remove the clamp asymmetry: either allow `photoperiodFactor > 1` to accelerate GDD (bounded, e.g. ≤1 + sensitivity) for long-day crops, or document that photoperiod is a delay-only brake and expose that clearly. Add a test that a long-day-sensitive crop flowers earlier under longer days.
2. Add per-crop photoperiod fields (`criticalDayLengthHours`, `sensitivity`, `response: 'long'|'short'|'none'`) to the catalog GDD block and `CropStand`, and replace the `cropId === 'winter_wheat'` hardcode in `quarterlyCropGdd` with a data-driven lookup.
3. Use `AMES_ANCHOR.latitudeDeg` (or a field location) instead of `DAYLIGHT_LATITUDE_DEG`, and publish `dayLengthHours`, the critical day and the applied multiplier through `FieldObservation` and a `buildObservation` alert with `enablingTool: 'plant_field'`.

## Evidence

Source-verified: `agronomy.ts:130,132-136,422-437,468-496`; `phenology.ts:26-58,592-610,615,636-663,666-716`; `catalog/data/crops/*.json` (no photoperiod keys); `observe.ts:173-190,885-1338`; `advanced-systems.ts:1614-1645`. Runtime probe unavailable (environment EIO), see folder README.
