# Stage 4 — Uneven zones

Question: with very different zone acreage, does `rollupZoneScalars` weight by acreage, or let a small zone dominate?

## What works

- **source-verified** `field-zones.ts#rollupZoneScalars` (:254-300) weights every scalar
  (`weedSeedbank`, `sprayDamage`, `pestLevel`, `diseaseLevel`) and every progress operation by
  `zone.acres`: `sum(value * acres) / acres` over zones that have a finite value.
- **source-verified** it skips undefined/non-finite values and returns null when no zone has the value, so a small zone with a value cannot outvote a large one.
- **source-verified** the live caller is `createFieldZones` (`field-zones.ts:555`) which stores the rollup as field `scalars`.

## Gaps

- `const total = zoneAcresTotal(zones); ... void total;` (:257,288) computes an unused total.
- Progress is weighted by acres only for zones that have that operation; a zone with 0 acres still contributes its value if it has one (acres 0 → no weight), which is correct.
- Zone quality from the grid (`qDayByZone`) is not part of this rollup; it is applied separately in `zoneCropValues`. Two rollup authorities for zone quality.

## Fix

- Drop the dead `total`, and unify zone quality aggregation (grid qDay) with the scalar rollup or document why they are separate.
