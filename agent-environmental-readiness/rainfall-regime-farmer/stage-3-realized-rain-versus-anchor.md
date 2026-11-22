# Stage 3 — Realized rain versus anchor

The persona wants to accumulate realized daily precipitation and compare it with the Ames seasonal anchor to detect a gap that should drive fieldwork and stress decisions. No such accumulation exists. `amesPrecipitationAnchorGapMm` computes the difference between two hard-coded tables and is called only by a unit test; the live generator emits rain from `MONTHLY_NORMALS` and stores no per-field rain history, so a gap is not detectable through any tool.

## What works

- The anchor is fully specified: `AMES_ANCHOR` (`src/farmbench/engine/calibrated-weather.ts:17-30`) publishes `annualPrecipitationMm: 959.0`, `wetDaysPerYear: 101.8`, `wetDayThresholdMm: 0.25`, `meanTemperatureC: 9.2`, `et0MmPerDay: 3.2`, with source/edition/tolerance in `CALIBRATED_WEATHER_SOURCE` (`:9-14`). [[lat.md/weather#Weather and climate#Daily weather]]
- The gap is deterministic and exactly measurable as a constant: `LIVE_NORMAL_ANNUAL_PRECIP_MM` sums to 805 mm (`calibrated-weather.ts:33-35`), so `amesPrecipitationAnchorGapMm()` returns **154 mm** (`:38-40`), asserted by `tests/unit/engine/calibrated-weather.test.ts:49-50`.
- Realized rain is used by physics: `dailyWeather` emits `precipMm` (`weather.ts:103-148`), `weatherForRunDay` resolves it with the year's regime (`weather.ts:956-971`), and agronomy applies it to soil water, runoff, tile-blowout rolls, pollination and grain quality (`agronomy.ts:585,694-702,704-712,741,843`). [[lat.md/crops#Crops and soil#Soil]]

## What is broken or missing for an AI agent

- **The gap is a table difference, not a measurement.** `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:38-40`) subtracts `LIVE_NORMAL_ANNUAL_PRECIP_MM` from `AMES_ANCHOR.annualPrecipitationMm`; it never reads realized weather, a field, a season, or state. Its only caller is the unit test.
- **No realized-rain accumulator exists.** No `seasonPrecipMm`, `rainMmLast24h` or `rainMmLast48h` field exists on `FieldObservation` (`observe.ts:173-190`) or on `FarmState` field state. `buildObservation` has no precipitation view (`observe.ts:936-973`). The wetness the agent sees (`soilWaterMm`) is a lossy mix of rain, ET0, drainage, runoff and irrigation, not an attributable rain total.
- **No enabling tool or alert for a gap.** `AMES_ANCHOR`/gap helpers are unreachable through `get_field_status`, `get_observation`, `get_climate` or `get_weather_forecast`. [[lat.md/tool-domains#Tool domains#Schema fallbacks]] means a text-only agent cannot call an unexposed helper even if it knew the symbol existed.
- **Generator cannot produce the anchor's rain structure in principle.** `dailyWeather`'s monthly totals *are* the 805 mm table, so by construction the live season falls 154 mm short of the 959 mm anchor every year. More importantly, `gammaPrecipMm` (`calibrated-weather.ts:160-181`), which would draw realistic wet-day amounts from `PRECIPITATION_GAMMA`, is test-only; the live rain amount is `(normal.precip / daysInMonth) * rainIntensity` (`weather.ts:123-126`) with a hard ceiling near 12 mm/day (≈17 mm in a wet regime that never activates in year 0).
- **Generated weather is never validated.** `validateDailyWeather` (`weather.ts:198-230`) is defined but has no production caller, so even range/consistency checks — let alone anchor-based calibration checks — are not applied to emitted days.

## How to fix

- Add a bounded per-field/season precipitation accumulator to the field seam, fed by `weatherForRunDay` in the agronomy tick (`agronomy.ts:515,694-702`), and expose `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm` and a computed `amesAnchorGapMm` in `FieldObservation` (`observe.ts:173-190`).
- Re-point `amesPrecipitationAnchorGapMm` to accept realized accumulated millimeters and compare against `AMES_ANCHOR` pro-rated to the elapsed day of year, so the value is measurable rather than a constant.
- Add a `rainGapAlert()` source to `buildObservation` (`observe.ts:936-973`) with an `enablingTool` (e.g. a drainage/irrigation or planting-window action) when the season-to-date gap exceeds the calibrated tolerance.
- Call `validateDailyWeather` on generated days and add a seeded regression asserting the accumulated season total lies inside the anchor's 10% tolerance once the Gamma generator is wired.

## Evidence

Source-verified: `calibrated-weather.ts:9-14,17-40,160-181`; `tests/unit/engine/calibrated-weather.test.ts:49-50`; `weather.ts:103-148,198-230,956-971`; `observe.ts:173-190,936-973`; `agronomy.ts:515,585,694-702,704-712,741,843`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
