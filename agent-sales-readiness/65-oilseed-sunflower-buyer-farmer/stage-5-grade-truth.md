# Stage 5 — Grade truth

The oilseed lot's stored grade must price the sale, with no ornamental flower grade leaking into the oil quote. The grade path is state-derived and caller-forge closed.

## What works

- `applyCropWorkOrderCompletion` stamps `grade` from persisted harvest state (`crop-completion.ts:1991-2005`: `phiViolated`, `crackedDowngrade`, `maltingGrade`, `diseaseGrade`, `sproutGrade`, `quality.grade`, `harvestGrade(...)`); a buyer cannot set it at sale.
- `spotQuoteForLot` uses `effectiveGradeForLot(lot)` (`markets.ts:611,632-649`), and `sell_direct` uses `directEffectiveGrade` from `effectiveGradeForLot`/`lot.grade` (`market-channels.ts:510-516,769`). `settledLotPriceCents` reads `input.grade` from those state-derived values (`market-sale-paths.ts:126-129`).
- `qualityAdjustedPriceCents` (`market-sale-paths.ts:76-84`) applies the canonical haircut from `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`); there is no ornamental grade key in that table, so an ornamental label cannot produce a premium.
- `GRADE_MULTIPLIERS` (`:223-231`) derives from the same table; `gradeMultiplier` (`:234-238`) would treat an unknown ornamental grade as 0.95 (a discount, not a premium), so an ornamental label cannot inflate an oil lot even if injected.

## What is broken or missing for an AI agent

- No oilseed-specific grade exists: the sunflower lot inherits generic grain grades (e.g. `US No. 1`/`sample`) from `harvestGrade` (`crop-completion.ts:1998-2005`); `RMA_CROP_PROFILES.sunflower` (`calibrated-finance.ts:174-191`) is a provisional insurance profile, not a sale grade.
- `gradeDiscountRate` silently defaults to 5% for an unknown grade (`grade-discounts.ts:64`), so an ornamental label would be treated as "slightly suspect" rather than rejected on an oil lot (F-04).
- `grade` is not in `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`), so a caller-grade alias is neither rejected nor reported (shared finding with scenario 63).
- No `oil quality/FFA` grade is published for `sunflower_oil` despite its programme text requiring oil >40% and FFA <2% (`specialty-contracts.ts:771-775`).

## How to fix

1. Add an oilseed grade key (or an `oilQuality` field) to the sunflower lot and `GRADE_DISCOUNTS` with provisional provenance.
2. Add `grade` to `IGNORED_SALE_PRICE_ARGS` and echo it on sale results.
3. Reject any grade not emitted by the oilseed harvest path on a sunflower lot rather than defaulting to 5%.

## Evidence

- `src/farmbench/engine/crop-completion.ts:1991-2005`; `engine/markets.ts:611,632-649,105-117`; `tools/registry/market-channels.ts:510-516,769`; `engine/market-sale-paths.ts:76-84,123-208,223-238`; `engine/grade-discounts.ts:19-64`; `engine/calibrated-finance.ts:174-191`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { lotId: '<oilseed-lot>', quantity: 100, grade: 'florist_a' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: lot's stored grade used at `markets.ts:611`, caller alias silently ignored. [[lat.md/enterprise-economics#Chains and sale paths]]
