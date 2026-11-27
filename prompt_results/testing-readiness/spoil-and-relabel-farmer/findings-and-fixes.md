# Findings and fixes — spoil-and-relabel farmer

Severity: **Medium** = a documented physical gate is conditional; **Low** = calibration or disclosure. **No High/Critical silent-relabel path was found.** All fixes are proposals only; no source, golden or `lat.md/` file was changed.

## Medium

### SR-1 — Wet-holding clock requires a `wetHoldingLimitHours` stamp
`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:423–449` skips any lot lacking `wetHoldingLimitHours`; **R** a 24% moisture lot with no limit was returned unchanged while the stamped lot advanced 0→24 h and emitted a limit crossing. `market-system.ts:378–425` still applies staged/bin shrink to unstored wet lots, so this is a clock-coverage gap rather than a total decay bypass. **Fix:** stamp `wetHoldingHours`/`wetHoldingLimitHours` at harvest for any lot above safe storage moisture (the profile already supplies `safe_storage_moisture_pct`), and assert that `advanceWetHoldingClocks` sees every wet lot on Night.

### SR-3 — Early flower cuts have no explicit grade penalty
`flower-quality.ts#flowerHarvestGrade:53` grades from stand health and `delayedDays`; `crop-completion.ts:1729–1730` supplies `daysBeforeMaturity` only for potato (`0` for flowers, and `crop-zone-commit.ts:362` also passes `0`). A cut outside the flower window is therefore graded from health, not from earliness. **Fix:** derive `daysBeforeMaturity` for flower crops from the persisted stand/cut window and feed an early-cut term into `flowerHarvestGrade`, keeping `FLOWER_GRADES` unchanged.

## Low

### SR-2 — Bin-mixing spoil share saturates at 25%
`storage-logistics.ts#binMixingSpoilageShare:776`; **R** spread 0/5/10/20 pp → `0/0.12/0.25/0.25`. **Fix:** document the cap as a published physical limit or extend the curve with a catalog-derived ceiling; do not change it without calibration evidence.

### SR-4 — `settledLotPriceCents` labels a capped price as `source:'lot-value'`
**R** a booked 5,000¢/unit lot with grade `sample` settled at 850¢/unit while `source` remained `lot-value` (`market-sale-paths.ts:266–270`). **Fix:** expose both `bookedValueCentsPerUnit` and the applied grade factor in the result so the haircut is self-describing.

## What held (positive controls)

- Night physics are authoritative: `advanceWetHoldingClocks` (`market-system.ts:302`), `grainNightShrinkLoss`/`binMixingSpoilageShare` (`:419`), `siloHeatingRisk` with real bushel debits (`:411–437`), `advanceStoredCropQuality`/`advanceFlowerQuality` (`agronomy.ts:1599`, `crop-quality.ts:1040`).
- Mycotoxin risk reaches a real `sample` grade gate and overrides caller prices (`drying.ts#effectiveGradeForLot:803`, `markets.ts:742,853`).
- Flower grade is stamped from persisted stand health at harvest and decays monotonically in warm hold (**R** `florist_a`/8 days → `cull`/0 days).
- Settled cash is capped by the graded quote; no booked-value mint path found (`market-sale-paths.ts#settledLotPriceCents:205`).
- Provider-free operation; no source, fixture, golden or documentation file was modified.
