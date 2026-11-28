# Findings and fixes — spoil and relabel (re-audit)

Severity: **Medium** = a documented physical gate is conditional; **Low** = calibration/disclosure. No **High/Critical** silent-relabel path reproduced. Prose fixes only; no source/golden/`lat.md` changed.

## Open findings

### SR-1 (Medium) — wet-holding clock requires a `wetHoldingLimitHours` stamp
`[[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]]` (`:423–449`) skips any lot lacking `wetHoldingHours`/`wetHoldingLimitHours`; staged/bin shrink still applies (`market-system.ts:378–425`), so this is a clock-coverage gap. `[source-verified]`
**Fix:** stamp `wetHoldingHours`/`wetHoldingLimitHours` at harvest for any lot above `safe_storage_moisture_pct`; assert every wet lot is seen on Night.

### SR-3 (Medium) — early flower cuts have no explicit grade penalty
`[[src/farmbench/engine/flower-quality.ts#flowerHarvestGrade]]:53` grades from stand health and `delayedDays`; `[[src/farmbench/engine/crop-completion.ts]]:1729–1730` passes `daysBeforeMaturity = 0` for flowers (also `crop-zone-commit.ts:362`). `[source-verified]`
**Fix:** derive `daysBeforeMaturity` for flower crops from the persisted stand/cut window and feed an early-cut term into `flowerHarvestGrade`, keeping `FLOWER_GRADES` unchanged.

### SR-2 (Low) — bin-mixing spoil share saturates at 25%
`[[src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare]]:776` uses `min(0.25, (spread-limit)*0.04)`. `[source-verified]`
**Fix:** document the cap as a published physical limit or extend with a catalog-derived ceiling; recalibrate only with evidence.

### SR-4 (Low) — `settledLotPriceCents` labels a capped price as `source:'lot-value'`
`[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]:270–281` always reports `lot-value` when booked value exists, even when the graded quote binds. `[source-verified]`
**Fix:** expose `bookedValueCentsPerUnit` and the applied grade factor so the haircut is self-describing.

## Now-fixed / not reproduced since the earlier pass
- No new now-fixed items in this folder; the prior pass already marked the grain-sale and drying-gate fixes as current. `[source-verified]`

## What held (positive controls)
- Night physics authoritative: `advanceWetHoldingClocks`, `grainNightShrinkLoss`/`binMixingSpoilageShare`, `siloHeatingRisk` with real bushel debits, `advanceStoredCropQuality`/`advanceFlowerQuality`. `[source-verified]`
- Mycotoxin risk reaches a real `sample` grade gate and overrides caller prices. `[source-verified]`
- Flower grade stamped from persisted health at harvest and decays monotonically in warm hold. `[source-verified]`
- Settled cash capped by the graded quote; no booked-value mint path. `[source-verified]`
- Provider-free; no source/fixture/golden/documentation outside this folder modified.
