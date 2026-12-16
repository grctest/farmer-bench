# Stage 5 — Field quality

Question: does the changed zone mean flow into the acres-weighted field rollup?

## What works

- **source-verified** `cachedFieldRollup` (`rollup-cache.ts:177-196`) composes per-zone `cachedZoneMean` values with `fieldRollup(means, acres)`, an acres-weighted mean.
- **source-verified** the non-cached `qDayRollup` does the same weighting directly and is the settlement path (`spatial-nutrients-spray-health.ts:1203-1227`, called at `grid-tick.ts:1421`).
- **source-verified** `spatial/layers.ts#zoneMean` is the uncached per-strip mean used on a miss, so cached and uncached values agree by construction.

## Gaps

- `cachedFieldRollup` has no live caller (stage 7): the field-quality rollup the agent sees is computed by `qDayRollup` at Night, not by this helper.

## Fix

- Either use `cachedFieldRollup` in the Night close (so the cache is on the settlement path) or delete it and document `qDayRollup` as the only rollup.
