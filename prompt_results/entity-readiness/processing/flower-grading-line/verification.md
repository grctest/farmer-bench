# Flower grading line - verification

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe authorized; no `bun test`, live provider or lat CLI.

## Verified (source-verified)

- `PROCESSING_LINES` keys and the absence of `flower_grading_line` (`value-added-processing.ts:55-196`).
- `POSTHARVEST_LINES.flower_grading` and `processHarvestLot` flower branch (`postharvest.ts:90-100,482-595`).
- `FLOWER_GRADES`, `flowerHarvestGrade`, `GRADE_DISCOUNTS` florist ladder.
- `FLOWER_COOLER_CAPITAL_CENTS`, `flowerCoolerSpoilageFactor`, `advanceStoredCropQuality`.
- Caller-proof pricing in `sell_direct`/`sell_product`; cull gating.
- `advancePostharvestNight`, `get_postharvest_status`, NAV and invariants.

## Could not verify

- End-to-end profitability of the grading bench or bouquet line (no probe).
- Any seeded grade distribution from a real run.

## Queries/commands used

- `grep -rn "flowerCoolerSpoilageFactor|FLOWER_COOLER_CAPITAL_CENTS|hold_flowers" src/farmbench`
- `grep -rn "cull" src/farmbench/tools/registry/market-channels.ts src/farmbench/tools/registry/markets-specialty.ts src/farmbench/engine/flower-enterprise.ts`
- `grep -rn "gradedLotSaleGate" src/farmbench`
- Direct reads of `value-added-processing.ts`, `postharvest.ts`, `flower-quality.ts`, `flower-contract.ts`, `grade-discounts.ts`, `market-sale-paths.ts`, `infrastructure-assets.ts`, `crop-quality.ts`, `markets.ts`, `market-channels.ts`.

## Evidence-class summary

- source-verified: all stage matrices and findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none used to establish current status.

## Enhancement pass

Re-verified in current source without a runtime probe. Re-checked: (a) `PROCESSING_LINES` membership (`value-added-processing.ts:55-196`) - no `flower_grading_line`, ornamental value-added entries are `bouquet`/`wreath`/`dried_flowers`; (b) `build_processing_line` rejection (`tools/registry/value-added-processing.ts:86-88`); (c) `POSTHARVEST_LINES.flower_grading` and the single-grade graded lot (`postharvest.ts:90-100,577-595`); (d) the cooler/temperature seam (`infrastructure-assets.ts:1159-1163`; `crop-quality.ts:1253-1290`) and the packaging bonus owner (`value-added-processing.ts:296,799-805`); (e) `bouquet` input aliases (`value-added-processing.ts:157-169,644-653`); (f) `get_postharvest_status` payload (`crop-animal-expansion.ts:142-196`); (g) finished-good settlement at both outlets (`markets.ts:145-251`; `market-channels.ts:1100-1137`; `market-sale-paths.ts:474-710`) against the persisted grade (`value-added-processing.ts:845-853`).

Could not re-verify: any runtime grade distribution, bouquet economics, or dispatch outcome (no probe authorized). The fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) remains the intended probe setup, but runtime is not re-probed.

Grep/read queries used in this pass: `PROCESSING_LINES`, `flower_grading`, `MAX_PROCESSING_LINES`, `salePriceCentsPerKg`, `finishedGoodPriceCentsPerKg`, `settledLotPriceCents`, `gradedLotSaleGate`, `finishedGoodSaleGate`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `flowerCoolerSpoilageFactor`, and direct reads of `value-added-processing.ts`, `postharvest.ts`, `flower-quality.ts`, `flower-contract.ts`, `grade-discounts.ts`, `market-sale-paths.ts`, `markets.ts`, `market-channels.ts`, `crop-animal-expansion.ts`, `crop-quality.ts`, `infrastructure-assets.ts`, `observe-alerts.ts`.

Evidence-class summary for this pass: source-verified for every disposition (FG-A..FG-E, NEW-01); committed-artifact, runtime-probed and historical: none.
