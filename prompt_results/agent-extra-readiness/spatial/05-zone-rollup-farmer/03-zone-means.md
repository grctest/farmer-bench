# Stage 3 — Zone means

Question: are zone means weighted by worked area or acreage rather than a plain arithmetic mean of cells?

## What works

- **source-verified** `qDayRollup` (spatial-nutrients-spray-health.ts:1203-1227) computes each
  zone mean as the arithmetic mean of its cells, rounded to 1e-6, then aggregates the field as
  `sum(mean * zoneAcres) / totalZoneAcres` - acreage-weighted at the zone level, with an empty
  zone neutral at 1 and a zero-acre field neutral at 1.
- **source-verified** the cells in a zone strip are equal-area (same `cellM`), so the plain cell
  mean is already an area-weighted mean within a zone.
- **source-verified** the live caller is the grid Night close (`grid-tick.ts:1421`), whose
  `cellsByZone` are the zone strip cell indexes and whose `zoneAcres` come from the field zones.

## Gaps

- `workedFraction` is not part of the denominator: never-worked cells keep qDay 1 and are averaged with worked cells, so a half-worked zone reads as a blend rather than the worked mean. That matches the "neutral untouched cell" design but is not "worked-area weighted".

## Fix

- If worked-area means are intended, pass per-zone worked cell counts and average over worked cells; otherwise document the neutral-cell semantics in `lat.md/spatial-internals.md#Cell nutrient and spray health`.
