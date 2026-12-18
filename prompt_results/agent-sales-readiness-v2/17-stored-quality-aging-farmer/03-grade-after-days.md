# Stage 3 - Grade after days: `grainGradeAfterStorageDays`

**Question:** is the regrade written onto the sellable lot?

## What works

- The helper is live, not dead code. It is called from two Night writers:
  1. `advanceStoredCropQuality` ([src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), calls at ~1526 for malting/feed and ~1552 for other grades), itself called by the agronomy Night pass ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts)).
  2. `ageStoredGrainGradesNight` ([src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts), call at ~248), itself called from the market Night pass at ~750.
- Both writers spread the result onto the lot itself (`{ ...lot, grade: regraded }` / `grade: aged`), so the mutation is persisted on the sellable lot, not a local copy.
- The ladder is monotone and crop-aware ([src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays](../../../src/farmbench/engine/crop-quality.ts)):

  | days (non-sensitive / sensitive) | US No. 1 | US No. 2 | malting |
  | --- | --- | --- | --- |
  | 60 / 40 | US No. 2 | US No. 2 | malting |
  | 120 / 80 | US No. 3 | US No. 3 | malting |
  | 180 / 120 | sample at 240 | sample at 240 | feed |
  | 240 / 160 | sample | sample | feed (sample at 365) |

  Fixed-input probe: sensitive corn at 45 d -> `US No. 2`, 90 d -> `US No. 3`, 181 d -> `sample`; malting at 121 d -> `feed`.
- Storage sensitivity is a real catalog identity, not a guessed set: `STORAGE_SENSITIVE_CROP_IDS` and `isStorageSensitiveCrop` ([src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS](../../../src/farmbench/catalog/crops.ts)).
- The regraded grade reaches the sale: `effectiveGradeForLot` reads `lot.grade` ([src/farmbench/engine/drying.ts#effectiveGradeForLot](../../../src/farmbench/engine/drying.ts)), and both `spotQuoteForLot` ([src/farmbench/engine/markets.ts#spotQuoteForLot](../../../src/farmbench/engine/markets.ts)) and `settle_elevator` ([src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts), ~1741) consume it. See [06-settlement-coupling.md](./06-settlement-coupling.md).

## What is broken

### F10 (Low-Medium) - two independent aging implementations, no shared authority

`advanceStoredCropQuality` and `ageStoredGrainGradesNight` implement the same ladder with different idempotency models (`storageLossPct` vs `lastMarketGradeAgeOrdinal`) and different eligibility (storability record vs no storability record). They happen not to double-age today only because each skips the other's lots (`ageStoredGrainGradesNight` returns early when `quality.storability !== undefined`, [src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts), ~222-239). Any future lot that carries both fields would be aged twice, and the two ladders can drift independently.

### The ladder is one-way; there is no recovery entry

`grainGradeAfterStorageDays` only ever returns the same grade or a worse one, and both writers feed it the *current* grade, so a lot that has reached US No. 3 can never return to US No. 2 even after drying (see [04-drying-recovery.md](./04-drying-recovery.md)). The docs describe aging but never state the one-way property for the agent.

### No projection is published

The ladder is not exposed as a readout anywhere (see [01-orientation.md](./01-orientation.md), F5). The agent cannot ask "what will this lot grade in 10 days?" even though the pure function is available.

## How to fix

1. Extract one authority, e.g. `storedGrainGradeOutcome(lot, clock): { grade, lossPct, days, regraded }` in `crop-quality.ts`, and make both Night writers delegate to it (the market writer keeps its own idempotency stamp but not its own thresholds).
2. Publish the projection: `projectedGradeInDays(lot, days, isStorageSensitiveCrop(lot.productId))` used by storage observation and `get_storage_status`.
3. Document the one-way ladder in `lat.md/crops.md#Crop quality and rotation memory`, or add a recovery rule (e.g. re-grade from days-since-last-drying rather than absolute days).

**Evidence:** [src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), [src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts), [src/farmbench/catalog/crops.ts#isStorageSensitiveCrop](../../../src/farmbench/catalog/crops.ts).
