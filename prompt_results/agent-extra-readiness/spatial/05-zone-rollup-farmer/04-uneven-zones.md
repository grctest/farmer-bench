# Stage 4 — Uneven zones

Question: with very different acreage, does `rollupZoneScalars` weight by acreage rather than an arithmetic mean?

## Source-verified weighting

`src/farmbench/engine/field-zones.ts#rollupZoneScalars:249-...` uses a `weighted(pick)` helper (`:253-266`) that sums `value × zone.acres` over zones supplying finite values and divides by their summed acres, returning `null` when no acreage is present. Per-operation `progress` uses the same acres-weighted form (`:271-282`). `void total` at `:283` leaves `zoneAcresTotal` unused in this function.

Caller: `field-zones.ts:544` (`scalars: rollupZoneScalars(zones)` in the zone view/assertion path); tests also call it.

## Runtime probe [runtime-probed]

`pure.ts` with `small = 10 ac` (pest 100, sprayDamage 100) and `large = 90 ac` (both 0): result `pestLevel: 10`, `sprayDamage: 10` — exactly `100 × 10/100`. A plain arithmetic mean would have returned 50. Acreage weighting is confirmed.

## Verdict

**Works [source-verified + runtime-probed].** No small-zone dominance at the scalar-rollup layer. This is separate from `qDayRollup`, whose zone *means* are unweighted (stage 3).

## Fix

No logic change. Add a test with three uneven zones and mixed `undefined` scalar values asserting the divisor excludes zones with no value.
