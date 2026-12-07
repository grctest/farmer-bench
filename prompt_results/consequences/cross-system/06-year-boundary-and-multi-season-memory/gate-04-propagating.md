# Gate 04 — Propagating

Legacy reaches next-year fields, herds, lots, buyers and payables through persisted ids.

- Soil legacy reaches the following crop through `soilMemoryYieldFactor` (`yield.ts`) and
  `soilGradingQualityFactor` (`soil-grading.ts:548-551`) and NAV's soil bucket
  (`scoring.ts:404,415`).
- Rotation legacy reaches the next crop through `refinedRotationQualityFactor`
  (`crop-quality.ts`).
- Disease reaches the next sale through `livestockSaleGate` and herd state.
- Debt reaches next year through the obligation ledger; standing through the buyer key
  (`buyer-standing.ts:32`).
- Stored lots carry grade and shrink into next season's sale (`advanceStoredCropQuality`).

Verdict: **pass** (source-verified coupling). Cross-entity runtime not probed.
