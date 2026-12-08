# Verification

## What was verified

- All cited storage/grading symbols exist: `advanceStoredCropQuality`, `advanceWetHoldingClocks`, `binMixingSpoilageShare`, `siloHeatingRisk`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `flowerHarvestGrade`, `advanceFlowerQuality`, `FLOWER_GRADES`, `settledLotPriceCents`, `scoreFarmRun`.
- Wet holding is aged from the market pass and the Night shrink prices wet-bin, mixing and heating losses (source-verified).
- `effectiveGradeForLot` is shared by every grain outlet and caps to `sample` from persisted truth (source-verified).
- Flower grade decay is monotone and forces cull at zero vase life or 75% damage (source-verified).
- Sale price is `min(book value, grade-adjusted quote)` (source-verified).
- NAV sums `lot.valueCents` (source-verified).

## What was not verified

- No runtime probe: no dispatcher probe authorized, no tests, no model provider, no lat CLI. No lot was actually decayed or sold.
- `SPL-01` and `SPL-02` are proven by source arithmetic, not by executing a season.
- The full Night pipeline was sampled; other storage branches (forage, produce, root) were not exhaustively traced.

## Search queries

- `grep -n "export (function|const) (advanceStoredCropQuality|advanceWetHoldingClocks|binMixingSpoilageShare|siloHeatingRisk|mycotoxinRiskIndex|effectiveGradeForLot|flowerHarvestGrade|advanceFlowerQuality|FLOWER_GRADES|settledLotPriceCents|scoreFarmRun)" src/farmbench --include *.ts`
- `grep -n "advanceWetHoldingClocks\(|binMixingSpoilageShare\(|siloHeatingRisk\(|advanceStoredCropQuality\(|mycotoxinRiskIndex\(|effectiveGradeForLot\(|flowerHarvestGrade\(|advanceFlowerQuality\(|settledLotPriceCents\(" src/farmbench --include *.ts`
- `grep -n "wetHoldingHours" src/farmbench/engine --include *.ts`
- `grep -n "clearWetClockIfDry" src/farmbench --include *.ts`
- `grep -n "defaultPricers|collectRawSums|inventory:" src/farmbench/engine --include scoring.ts`

## Evidence summary

Counts: Medium 2 (SPL-01, SPL-02), Low 1 (SPL-03), Critical/High 0. All source-verified.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".

## Enhancement pass

Re-verified against current source on 2026-12-08. Runtime was not re-probed (no dispatcher probe, no tests, no model provider, no lat CLI); the fixed setup above still applies.

- **Re-verified (source-verified):** SPL-01 (`engine/crop-quality.ts:1296-1318`; `engine/grade-discounts.ts:64`; `engine/scoring.ts:565-569`); SPL-02 (`engine/drying.ts:214-241, 346-356`; `engine/storage-logistics.ts:806-837`); SPL-03 (`engine/flower-quality.ts:113-120`; `lat.md/flowers.md:37`); sale authority `settledLotPriceCents` (`engine/market-sale-paths.ts:474, 687-699`); `scoreFarmRun` (`engine/scoring.ts:1028`); grading gates (`engine/drying.ts:918-962, 970, 1192`).
- **New:** NEW-01 - the malting/feed early return (`engine/crop-quality.ts:1483-1503`) regrades without writing down `valueCents`, so NAV keeps book value while the sale quote falls from the malting (0) to feed (0.12) haircut (`grade-discounts.ts:33,40`).
- **Could not verify:** no lot was actually decayed, stored or sold; SPL-01, SPL-02 and NEW-01 are source arithmetic, not executed seasons. Forage/produce/root branches were sampled, not exhaustively traced.
- **Queries used (reads/greps):** `advanceStoredCropQuality`, `advanceWetHoldingClocks`, `binMixingSpoilageShare`, `siloHeatingRisk`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `flowerHarvestGrade`, `advanceFlowerQuality`, `FLOWER_GRADES`, `settledLotPriceCents`, `scoreFarmRun`; direct reads of `crop-quality.ts:1210-1597`, `drying.ts:200-359, 910-969`, `storage-logistics.ts:770-849`, `flower-quality.ts:40-255`, `flower-contract.ts:20-59`, `market-sale-paths.ts:460-489, 660-709`, `scoring.ts:545-584, 1015-1044`, `lat.md/flowers.md:20-49`.
- **Evidence classes:** source-verified for every material claim; no committed-artifact, runtime-probed or historical evidence added.
- **Counts:** confirmed 3, corrected 0, invalidated 0, new 1.
