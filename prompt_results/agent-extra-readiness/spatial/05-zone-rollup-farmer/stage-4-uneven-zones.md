# Stage 4 — Uneven zones

Question: give zones very different acreage; does `rollupZoneScalars` weight by acreage, or let a small zone dominate?

## Source evidence

`rollupZoneScalars` (`src/farmbench/engine/field-zones.ts:253-300`):

- For each optional scalar (`weedSeedbank`, `sprayDamage`, `pestLevel`, `diseaseLevel`) it sums `value × zone.acres` and divides by the acres that actually carry a value. A small zone cannot dominate a large one unless the large zone has no value.
- Per-operation `progress` is weighted the same way.
- It returns `null` for a scalar when no zone carries it or total acres is 0.

Verified down the chain: `zoneAcresTotal` sums zone acres and the pattern ignores non-finite values.

## Live caller

`describeFieldZones` (`field-zones.ts:557`), exposed as the `get_zones` reader. It is **not** consumed by scoring, harvest or the grid tick.

## What is missing

- The acres-weighted scalars are an observability view only. Nothing settles on them: `zone.sprayDamage` priced into NAV or yield does not go through this helper (see stage 5).
- Zone acres may exceed field acres by up to `ZONE_ACRES_TOLERANCE` (0.01) and the headland is excluded from the denominator, so the rollup covers zones only, not the field.

## Assessment

Acreage weighting is correct where it is used. The helper is advisory, not a settlement input.

Runtime behavior: **not re-probed**.
