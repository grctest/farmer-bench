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
