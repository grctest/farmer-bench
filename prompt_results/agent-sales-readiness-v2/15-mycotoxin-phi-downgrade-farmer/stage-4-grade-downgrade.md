# Stage 4 — Grade downgrade

The canonical `GRADE_DISCOUNTS` table applies a 15% haircut to `sample` grade, and `settledLotPriceCents` applies it as a floor/fallback at sale. One specific escape hatch remains: when a lot carries an explicit per-unit value above the market quote, `premiumSignalled` lets settlement realize that book value instead of the graded quote, so a downgraded lot may not actually pay less.

## What works

- `GRADE_DISCOUNTS['sample'] = 0.15` (`src/farmbench/engine/market-sale-paths.ts:36`); `qualityAdjustedPriceCents` applies `1 − 0.15` (`:61-69`).
- `settledLotPriceCents` (`:109-194`) computes `gradeAdjustedMarketPriceCents` (`:119-122`) and uses it as the floor for every priced lot (`:172-193`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `sell_spot` passes `grade: 'sample'` for PHI/mycotoxin-flagged lots (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:418-427`) and settles at the returned price (`:468-489`), with `recordSaleReputation` updating standing (`:491-493`).
- `GRADE_MULTIPLIERS` is derived from the same table (`market-sale-paths.ts:209-217`), so grade representations agree.

## What is broken or missing for an AI agent

- **F-04 — sample-haircut bypass.** `premiumSignalled` is true when `explicitPerUnit > marketPrice`, `settledValueFactor > 1`, `qualityIndex > 1` or an explicit non-discount grade is present (`market-sale-paths.ts:164-171`). In that case `:173-180` returns `max(settledValue, gradeAdjustedMarketPrice)`, ignoring the sample haircut. A PHI lot's `valueCentsPerUnit` is written from `crop.base_price × settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1087,1130`), so a base price above the current market quote can trigger the bypass unintentionally.
- The observation row shows `grade: 'sample'` and `gradeDiscountRate: 0.15` (`src/farmbench/engine/observe-views.ts:326-350`) but not the realized price, so the agent cannot detect the bypass from pre-sale data.

## How to fix

- Make a discounted grade (`gradeDiscountRate > 0`) hard-cap the realized price at `gradeAdjustedMarketPriceCents` unless a separate, explicitly audited premium field is present on the lot; do not treat a stale book value as a premium signal.
- Echo `priceCentsPerUnit`, `source` and `sampleGradeApplied` in the sale result so the agent can verify the haircut was applied.

## Evidence

Source-verified: `market-sale-paths.ts:36,61-69,109-194,209-217`; `markets-tool-sell-spot.ts:418-427,468-493`; `crop-completion.ts:1087,1130`; `observe-views.ts:326-350`. Runtime probe unavailable (EIO), see folder README.
