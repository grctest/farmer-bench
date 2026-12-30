# Quality multiplier

Find live callers of `gradeMultiplier` on the persisted honey grade; does it reach the settlement price?

## Live caller chain

1. `honeyStateGrade(state)` in [`registry-livestock-sales.ts:238`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:238) derives the worst persisted honey grade from `honeyGradeFromHiveState` and any declared `entry.honeyGrade`.
2. `sellLivestockProduct` sets `apiaryHoneyGrade` ([`registry-livestock-sales.ts:740-741`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:740)), folds it into `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])`, and calls `settledLotPriceCents` ([`registry-livestock-sales.ts:769-782`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:769)).
3. `settledLotPriceCents` ([`market-sale-paths.ts:645`](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:645)) applies `qualityAdjustedPriceCents` → `gradeDiscountRate` → canonical `GRADE_DISCOUNTS` (A 0, B 0.10, C 0.28, processing 0.60), and `market-sale-paths.ts:930` `gradeMultiplier` maps those to 1 / 0.9 / 0.72 / 0.4.
4. `harvestApiaryHoney` also uses `gradeMultiplier` to size the lot's `valueCents` and the `honeyGradeMultiplier` readout ([`registry-apiary-harvest.ts:243-245`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:243), [`397`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:397)).
5. The sale response's `honeyGradeMultiplier: gradeMultiplier(apiaryHoneyGrade)` ([`registry-livestock-sales.ts:1682`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:1682)) is a readout, **but it reports the same value that already fed `settledLotPriceCents`**, so it is not merely cosmetic.

## Probe (seed 1, traceable lot, 100 lb)

| Harvest grade | Lot `valueCents` | `honeyGradeMultiplier` | Sale price | Revenue | Cash delta |
|---|---|---|---|---|---|
| A | 110,000 | 1 | 500c/lb | 50,000c | 49,875c |
| B | 99,000 | 0.9 | 450c/lb | 45,000c | 44,887c |
| C | 79,200 | 0.72 | 360c/lb | 36,000c | 35,910c |
| processing | 44,000 | 0.4 | 200c/lb | 20,000c | 19,950c |

The multiplier is live and reaches cash. This stage works.

## Caveats

- The grade fed to the multiplier is re-derived at sale from hive health ([`registry-livestock-sales.ts:238`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:238)), so a lot harvested at A can settle at B if the colony got sick in between (probe `sickHive` paid 450c for a lot stored as A).
- `honeyStateGrade` takes the worst grade over all colonies, so the multiplier can be dragged down by an unrelated hive.
- `GRADE_DISCOUNTS` has honey grade labels mixed into the shared crop/livestock table; a future honey grade label must be added there or it will take the 5% unknown-grade default.

## Fix

- Snapshot the per-lot grade at harvest and have the sale use the lot's persisted grade (or at least the source colony's grade) rather than the apiary-wide worst and current health.
- Keep the readout but derive it from the same resolved `productGrade` passed to `settledLotPriceCents` so response and payment cannot diverge.
