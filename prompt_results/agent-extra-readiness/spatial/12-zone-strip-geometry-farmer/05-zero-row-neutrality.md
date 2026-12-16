# Stage 5 — Zero-row neutrality

Question: squeezed to a tiny share, does a zone contribute zero cells and stay neutral in rollups instead of crashing or skewing?

## What works

- **source-verified** a zone allocated zero rows gets `out[zone.id] = []` (`grid-tick.ts:620-623`), not an absent key.
- **source-verified** `spatial/layers.ts#zoneMean` returns 1 when a strip has no cells (`count === 0` → neutral, :269), and `qDayRollup` treats an empty cell list as neutral 1 (`spatial-nutrients-spray-health.ts:1214-1218`).
- **source-verified** the zone index builder initializes every zone id to `[]` and only appends cells for existing strips (`grid-tick.ts:1298-1318`), so a zero-row zone remains present and empty.
- **source-verified** `assertFieldZones` allows 1..6 zones with acres within tolerance, so a zero-acre zone is not rejected outright, and nothing divides by `zone.rows`.

## Gaps

- A zero-row zone still counts in the field rollup denominator only through `zoneAcres` (acres, not rows), so a zone with acres but zero rows (possible when `usableRows` is small relative to its share) contributes its acres with a neutral mean of 1 in `qDayRollup`, slightly inflating the field mean.

## Fix

- Weight zone means by covered cells or by `min(zoneAcres, stripArea)` rather than nominal acres, or warn when a zone gets zero rows despite positive acres.
