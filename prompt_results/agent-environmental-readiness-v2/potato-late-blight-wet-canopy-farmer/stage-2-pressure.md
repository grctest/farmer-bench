# Stage 2 — Pressure

**Verdict: Functional and seeded.**

## Design intent

`lat.md/weather.md#Daily weather` states every weather draw is keyed by seed/day and that year zero reports a real regime. `lat.md/crops.md#Crop quality and rotation memory` promises rotation memory prices repeat host crops.

## What works

- [source-verified] `potatoBlightPressure` (`crop-quality.ts:50-89`) builds a 10–30 °C mild-temperature envelope, a moisture term `min(1, precipMm/4)`, a stage canopy factor (`flowering` = 1, `mature` = 0.45), and a rotation term `min(0.25, priorPotatoSeasons * 0.08)`, clamped to [0, 1].
- [source-verified] `agronomy.ts:1019-1030` supplies `tMinC/tMaxC/precipMm` from the field-local weather for the current tick and counts `fieldHistory` entries with `cropId === 'potato'` as the rotation term.
- [runtime-probed] Seed-1 style inputs: mild wet flowering day with 3 prior potato seasons → **0.99**; same temperature with zero rain and no rotation → **0**. The helper is non-neutral and responds to both levers.
- [source-verified] `state/invariants-sensing-marketing-water.ts:152-153` validates `blightPressure ∈ [0,1]`, so a persisted pressure cannot drift out of band.

## What is broken or missing for the agent

- [source-verified] The rotation term saturates at 0.25 after ~4 potato seasons and the wetness term saturates at 4 mm/day, so a wetter or longer-rotated field is indistinguishable from a saturated one (P-03, low severity).
- [source-verified] Pressure is re-derived each tick from *current* weather; the persisted `field.cropQuality.blightPressure` is the latest night's value, not a seasonal integral or a forecast (P-01).

## How to fix

- Publish `blightPressureBand` (p10/p50/p90 across the next 7 seeded forecast days) via `forecastWeatherWithConfidence`, and carry a bounded consecutive-wet-day count in the pressure input (P-01/P-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Pressure is weather/rotation-derived but single-day and saturating (Medium). Open lens-level caveats: Medium Single-day pressure saturates early (see findings-and-fixes.md).
