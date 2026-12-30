# 06 — Settlement coupling: does the elevator price use the regraded value?

## Live chain

```
lot.grade  (rewritten nightly by
            crop-quality.ts#advanceStoredCropQuality and
            market-system.ts#ageStoredGrainGradesNight)
   └─► drying.ts#effectiveGradeForLot(lot)            (persisted grade + refusal/bruise/germination caps)
        └─► crop-quality.ts#settlementGradeCapForLot  (mycotoxin/sample ceiling)
             └─► market-sale-paths.ts#settledLotPriceCents
                  ├─ gradeAdjustedMarketPriceCents = marketPrice * (1 - GRADE_DISCOUNTS[grade])
                  ├─ min(book value, gradeAdjustedMarketPriceCents)
                  ├─ rootStorageSettlementDock(storageQuality) — storageLossPct cap on every lot
                  └─ buyer terms / delivery-miss penalty
                       └─ sell_spot / settle_elevator pays that price
```

Live callers verified:

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` builds
  `spotGrade` via `settlementGradeCapForLotForLot` (line ~600) and passes it to
  `settledLotPriceCents` (line ~632).
- `src/farmbench/tools/registry/logistics.ts#settle_elevator` prices off the
  engine market quote and the lot's persisted grade (`effectiveGradeForLot`),
  and ignores caller `priceCentsPerBu` / `basisCentsPerBu` /
  `premiumCentsPerBu` (echoed in `ignoredArgs`, line ~2241).
- `src/farmbench/engine/markets.ts#spotQuoteForLot` (used by `get_spot_quote`)
  uses `effectiveGradeForLot(lot)` and `settledLotPriceCents` — the same
  chain, so a quote is not an advisory approximation.

## Runtime evidence (seed 1, dispatcher probe)

From `probes/probe-full-year-fast.ts` (same injected 1000-bu `corn_early` lot):

- Day 1, `grade: US No. 1`, `settle_elevator` pays **460 c/bu** (`revenueCents = 460000`, `gradeDiscountCents = 0`).
- After 82 night ticks (day 84) the grade is `US No. 3`; the fast dispatcher
  probe shows `gradeAdjustedMarketPriceCents = 437` and
  `priceCentsPerUnit = 400` before drying (the extra 37 c/bu is the hidden
  `storageLossPct` settlement dock) and `priceCentsPerUnit = 437` after drying
  (grade haircut still applied: `gradeDiscountCents = 20401` on 887 bu).
- The full-year run selling at day 365 reproduces the same coupling with the
  then-current grade (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)).

## Caller-price rejection

- `sell_spot` rejects caller pricing keys before any cash move:
  `attemptedSpotPriceArgs` → `INVALID_SALE` with
  `rejectionCode: 'CALLER_PRICING_IGNORED'`.
- `settle_elevator` with a `lotId` reads the engine market price and only uses
  caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in the
  no-lot `PREVIEW_ONLY` calculator; on a real lot they are echoed as
  `ignoredArgs`.
- `get_spot_quote` documents and implements "caller prices are never accepted".

## Verdict

**Working.** The regraded grade and the hidden storage-loss share both reach
the realised settlement price; caller marks cannot override them.

## Finding

The `storageLossPct` settlement dock (`rootStorageSettlementDock`) is applied
to grain lots but the number is not exposed in any grain readout (see
[01-orientation.md](01-orientation.md)). An agent that checks the quote sees a
price below `gradeAdjustedMarketPriceCents` with no visible cause.

