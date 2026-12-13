# Gate 5 — Persistent (cover mix)

Verdict: **Partial** (source-verified).

What survives:

- `field.intercrop` (with `terminatedYearIndex/Day`, grazing records) persists in `FarmState` across ticks and phases; a new `plant_intercrop` is refused until the old seam is terminated (`intercropping.ts:176-181`).
- `field.fieldHistory` keeps the `(cover_mix, yearIndex, N-lb)` row written by `withFieldHistoryOncePerCropYear` (`crop-operations.ts:1496`), bounded by the history cap.
- `field.weedSeedbank` is a persisted field scalar (`src/farmbench/engine/state/field-state.ts`), and `serviceCreditPostedYearIndex` persists the credit watermark.
- `field.forageKgHa` and `coverGrazingHistory` persist a whole-field cover stand's grazing legacy.

Gaps at the year boundary:

- Nothing resets or advances an *unterminated* intercrop at year rollover: the seam keeps `plantedYearIndex` of the old year and `age` keeps growing, so late termination remains possible indefinitely. That is persistence, but also the absence of any "deadline missed" state.
- No seed-set flag, no seedbank increment and no planting-delay state exists for a cover left standing into the following crop year; the next crop can be planted on the same field with only the rotation `×1.02`/`-0.05` effects, i.e. the legacy is *beneficial* even when the cover was never terminated. `applyCoverTermination` does not require a terminated intercrop seam.
- `weedSeedbank` default is `0.15` and is only multiplied by 0.85 on whole-field termination; it is not incremented by an escape.

Exact source symbols: `plantIntercrop`, `terminateIntercrop`, `withFieldHistoryOncePerCropYear`, `advanceWeedSeedbank`, `serviceCreditPostedYearIndex`.
Evidence class: source-verified.
