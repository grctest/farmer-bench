# Findings and fixes - value-added / direct marketing farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## VA-01 - No fixed-seed processing/direct margin (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** `docs/reference/scripted-year-baseline.json` is mixed and unprofitable on seeds 1-3; no value-added/direct attempt exists.
- **Fix:** add a processing+direct lifecycle driver with paired evidence and a `provisional-interim` band, reporting line-capital payback separately.
- **Positive regression:** 365-day attempt completes, invariants hold, output lots sell.
- **Negative regression:** no-op golden hash unchanged.

## VA-02 - Downgraded specialty grade prices at the default discount (Low)

- **Evidence class:** committed-artifact (lat.md marketing-channels#Specialty contracts) plus source-verified grade-table lookup path.
- **Where:** `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` appends `_downgraded` to the grade string; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` /
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` has no such entry, so `DEFAULT_GRADE_DISCOUNT` (5%) applies instead of the intended 40 c/bu failed-lot discount.
- **Why:** a failed identity-preserved lot may be priced better than intended (5% vs the 40 c/bu penalty), making contamination cheaper than the design says.
- **Fix:** register the downgraded grade explicitly or have `contaminationDowngrade` return a structured failed-lot flag consumed by `failedLotPriceCents`.
- **Positive regression:** a contaminated IP lot settles at the commodity price minus 40 c/bu.
- **Negative regression:** a conforming lot keeps its premium.

## Not confirmed / not re-reported

- F10-01 is resolved: `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` and every finished-good outlet found calls it (`markets.ts:229`, `market-channels.ts:877`, `markets-specialty.ts:967`, `community.ts:429`, `market-system.ts:1619`).
- `record_isolation` is registered at `markets-specialty.ts:698`.
- No `DUPLICATE_BATCH` code was found.
