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
