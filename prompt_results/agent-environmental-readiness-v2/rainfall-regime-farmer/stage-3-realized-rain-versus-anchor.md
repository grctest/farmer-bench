# Stage 3 — Realized rain versus anchor

**Design intent.** `lat.md/weather.md#Daily weather` says the calibrated Ames anchor now drives the live generator; the prompt asks whether a realized-vs-anchor gap is actually detectable.

**Exposed / reachable / functional**

- `AMES_ANCHOR.annualPrecipitationMm = 959.0` (`src/farmbench/engine/calibrated-weather.ts:17-30`) is consumed by the live generator through the solar normalization (`weather.ts:309-316`, ` Ames_ANCHOR.solarMjPerM2PerDay` at `:314`) and the monthly-normal totals (`weather.ts:156-173`).
- Realized rain is accumulated per field by `nextFieldRainAccumulator` (`weather.ts:103-121`), written in the agronomy tick (`agronomy.ts:817`) and exposed as `seasonPrecipMm` in `get_field_status` (`observability.ts:285-287`) and `get_nitrogen_balance` (`observability.ts:1249-1250`). So raw realized-vs-expected comparison is *possible* from published data.
- `amesPrecipitationAnchorGapForSeason(realized, day)` (`calibrated-weather.ts:53-66`) exists as the intended helper.

**Broken / missing for an AI agent**

- The helper's live caller passes **today's single-day precip**, not `seasonPrecipMm`: `amesAnchorGapMm: amesPrecipitationAnchorGapForSeason(todayWeather.precipMm, clock.day)` (`src/farmbench/engine/observe-views.ts:1021-1024`). At mid-season this reports roughly `959*day/365` of spurious deficit regardless of actual rain.
- `amesPrecipitationAnchorGapMm` (annual-constant gap, `calibrated-weather.ts:38-40`) has **zero** production callers — dead helper that the docs cite as the "anchor gap".
- No read tool returns a season-to-date realized-vs-anchor gap; `get_field_status` gives the raw accumulation but leaves the agent to do the proration itself.

**Fix.** Store a season-to-date `seasonPrecipMm` on `FarmState` (not only per field), feed it to `amesPrecipitationAnchorGapForSeason`, publish `anchorGapMm` in `buildObservation` and `get_climate`, and either wire or remove `amesPrecipitationAnchorGapMm`.
