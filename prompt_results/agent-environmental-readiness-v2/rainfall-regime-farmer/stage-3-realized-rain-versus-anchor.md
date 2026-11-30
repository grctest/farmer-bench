# Stage 3 — Realized rain versus anchor

Daily precipitation accumulates against the Ames anchor; the gap must be detectable in play.

## What works
`AMES_ANCHOR.annualPrecipitationMm = 959.0` (`src/farmbench/engine/calibrated-weather.ts:18-31`), `LIVE_NORMAL_ANNUAL_PRECIP_MM` sums to 805, and `amesPrecipitationAnchorGapMm()` returns 154 (runtime probe). `amesPrecipitationAnchorGapForSeason` prorates the expected total by day 1–365 (`:54-67`); probe at day 183 with 500 mm realized returned +19.19 mm. `buildObservation` publishes both `dailyAnchorGapMm` and `seasonAnchorGapMm` (`observe-views.ts:1233-1241`) and the field view publishes `seasonPrecipMm`/`seasonAnchorGapMm` (`:1611-1619`). The seed-1 series totals 875.6 mm (probe).

## What is broken or missing for an agent
The gap is only in the observation object; no named read tool returns realized-to-date mm, expected-to-date mm and the signed gap, so an agent must navigate a broad observation payload.

## Fix
Expose the three values plus solar gap through `get_weather_regime_status`.

## Evidence
[S] source-verified, [R] runtime-probed; former one-day/cumulative conflation is resolved (see `findings-and-fixes.md`).

## Renewal (current source)

Stage is functionally complete in observation: `amesPrecipitationAnchorGapForSeason` and `amesSolarAnchorGapMm` are called in `observe-views.ts:1233-1241,1611-1619` and `weather.ts`, with `dailyAnchorGapMm` separated from `seasonAnchorGapMm`. Only the dedicated read tool (F1) is missing.
