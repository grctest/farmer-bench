# Stage 5 — Zone value

Question: is `zoneCropValues` consumed by scoring to produce NAV, or left as an unused reader?

## What works

- **source-verified** `realism/zone-nav.ts#zoneCropValues` (:17-70) sums each zoned stand's value
  over its own zone acres, scaled by `min(1, qDayByZone[zone.id] ?? qDay)`, and returns
  `{ growing, perennial }` or `null` when no zone stand exists.
- **source-verified** it is consumed by `cropAssetValues` in `scoring.ts:1460-1480`, which adds
  the returned amounts to the NAV's growing/perennial buckets, so it is not an unused reader.
- **source-verified** when zones exist the field stand is not double-counted (the function returns
  non-null and the caller skips the whole-field valuation), and the comment records that zone
  yield potential is already embedded at planting so the rollup factor is not applied twice.

## Gaps

- A zone stand without a valuation (and without a compatible field valuation) is silently `continue`d, so its value is zero in NAV without a notice.
- The quality factor is clamped to [0,1]; a qDay above 1 (should not happen) would silently cap.

## Fix

- Emit a bounded notice for a skipped unvalued zone stand, and assert qDay <= 1 rather than clamping.
