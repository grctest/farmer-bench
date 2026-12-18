# Stage 3 — Hail swath

Question: does localized hail damage a field's panels and structures?

Status vs previous audit: **partially resolved** for infrastructure assets; still absent for
panels and every other structure.

## What works

- **source-verified** `hailSwathIntensity`
  (`src/farmbench/engine/weather.ts:1576-1625`) places a seeded band offset perpendicular to
  storm motion (up to ±3,000 m), along it (±10,000 m), with a 600 m default width (minimum
  50 m); it returns 0 outside the band and 0–1 inside. The wind direction and field centroid
  default deterministically when omitted.
- **source-verified** `hailDamageForField`
  (`src/farmbench/engine/weather.ts:1628-1637`) multiplies regional intensity × swath
  intensity × hail-risk multiplier.
- **source-verified** the crop path is fully localized:
  `src/farmbench/engine/agronomy.ts:1769-1804` passes the day's `windDirectionDeg` and the
  persisted microclimate `locationM`, applies the field's `hailRiskMultiplier`, and falls
  back to `HAIL_BACKGROUND_INTENSITY_SHARE` outside the swath.
- **source-verified** infrastructure assets now get the swath too:
  `src/farmbench/engine/infrastructure-assets.ts:1381-1391` scales hail severity by
  `hailSwathIntensity` for assets with a `fieldId` when a seed is supplied.

## Gaps

- **F2 [High]** Panels (and every `state.structures` entry) still take the uniform event
  severity. `events.ts:1189-1195` passes one global `severity`; the structures loop at
  `infrastructure-assets.ts:1338-1365` damages all of them. The energy installation has id
  `ENERGY-<year>-<n>` and name `<tech> energy installation`
  (`diversified-enterprises.ts:800-810`), so it has no field linkage at all. `hailDamageForField`
  has exactly one caller (`agronomy.ts:1791`).
- **N3 [Medium]** Even the asset path disagrees with the crop path: it calls
  `hailSwathIntensity({seed, day, fieldId})` with no `windDirectionDeg` and no `locationM`
  (`infrastructure-assets.ts:1386-1390`), so it uses the seeded default wind direction and
  the id-derived centroid rather than the live weather direction and persisted microclimate
  location used by crops. It also omits `hailRiskMultiplier`.

## Fix

- Extend `applyStructureWeatherDamage` with a per-structure severity map
  (`structureSeverities?: ReadonlyMap<string, number>`) and use it in the structures loop.
- In `events.ts`, for `hail`, map each energy site id (`site.id`) to
  `eventSeverityMagnitude(event) * hailSwathIntensity({seed, day, fieldId: site.fieldId, windDirectionDeg, locationM})`
  and pass the map; keep the background share for structures with no field.
- Pass `windDirectionDeg` (and `locationM`/`hailRiskMultiplier` when available) into the
  asset call at `infrastructure-assets.ts:1386`, or share one
  `hailSeverityForField` helper between agronomy and infrastructure (N3).
