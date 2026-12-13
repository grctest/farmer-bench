# Gate 3 - Progressive and bounded (winter wheat)

**Verdict: Pass.** Disease, moisture, sprout and spoilage losses are monotone in exposure and clamped; settlement is integer.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest combine settings, spray timing, storage/drying orders. |
| Registration and availability predicate | Harvest work-order registry; bounded combine envelope (`combineLossFromSettings` :355-413). |
| Handler | `crop-completion-harvest.ts`; `market-system.ts` Night. |
| Engine mutation | Yield loss, grade ceiling, lot quantity/moisture/grade aging. |
| Scheduler/Night caller | `tick.ts#runTick`, `market-system.ts` Night pass. |
| Persisted state | Lot quantity, grade, moisture, storageQuality, wetHoldingHours, grainTemperatureC, ledger. |
| Observation/alert | Sprout risk (`manage_harvest`), wet/silo notices, blight pressure. |
| Recovery action | Dry/aerate, sell early, divert. |
| Buyer/disposal gate | `settledLotPriceCents`, `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `harvest-moisture.ts#sproutDamagePctForHarvest` (harvest.ts :630), `#moistureCoupledHarvestLossPct` (:373); `crop-quality.ts#fusariumTimingAdjustment` (via `specialty-contracts`/pests); `drying.ts#mycotoxinRiskIndex` (:1331), `#grainNightShrinkLoss` (:721); `storage-logistics.ts#siloHeatingRisk` (:1050). |
| Evidence class | source-verified. Runtime not re-probed. |

## Bounds

- Sprout damage: `min(100, excess*2 + wetHours*0.05)` and a value factor
  `1 - min(0.25, pct/100*2)`; grades at published thresholds (`US No. 3`,
  `sprout_damaged`).
- Fusarium timing returns a bounded `valueFactor` and a grade ceiling; a wet
  head window cannot exceed `sample`.
- Moisture-coupled loss is clamped 0-100; combine rotor loss 25%, cracked 0.5.
- Winter wheat is `storage_sensitive`: Night shrink applies the 1.25
  multiplier; wet holding is bounded by the 48-96 h catalog window; silo
  heating adds 0.2%/day only past the warm+wet+held gate; lot quantity is
  floored at zero after each rounded loss.
- Frost injury is a graded factor (`frostKillFactor` with hardened slope for
  winter wheat), not a step.
