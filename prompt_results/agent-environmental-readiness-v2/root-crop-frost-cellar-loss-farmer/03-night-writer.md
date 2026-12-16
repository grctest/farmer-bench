# Stage 3 — Night writer

Question: does the Night tick apply the loss once and regrade the lot, rather than emitting a `ROOT_FROST_EXPOSURE` notice alone?

## What works

- **source-verified** `src/farmbench/engine/agronomy.ts:2202-2209` calls `applyRootFrostExposure` only at Night and only when `active: frost`, and writes the returned lots back into inventory.
- **source-verified** `applyRootFrostExposure` (`crop-quality.ts:483`) reduces `quantity` and `valueCents` by `keep`, regrades through `regradedRootGrade(lot.grade, previousLoss + lossPct)`, and accumulates `storageQuality.storageLossPct` clamped to 0.95. It emits one `ROOT_FROST_EXPOSURE` notice per lot-night.
- **source-verified** the notice is emitted alongside the mutation, not instead of it. The prompt's "suspected notice-only seam is resolved" is correct.

## Gaps

- The loss compounds across nights (storageLossPct accumulates), but grade is regraded from the *accumulated* loss each night, so a long cold spell can drive a lot to the worst grade quickly; there is no cap on grade regrades beyond the 0.95 loss clamp.
- The notice id includes the lot but not the loss, so a repeated Night updates nothing and appends a new notice each night.

## Fix

- Include the cumulative loss in the notice and cap nightly notices per lot.
