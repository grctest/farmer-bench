# Gate 3 - Progressive and bounded (oats)

**Verdict: Pass.** Losses grow with exposure and are clamped; settlement is integer.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest combine settings, spray, storage/drying orders. |
| Registration and availability predicate | Harvest work-order registry; bounded combine envelope. |
| Handler | `crop-completion-harvest.ts`; `market-system.ts` Night. |
| Engine mutation | Yield/grade/moisture losses and lot aging. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` Night. |
| Persisted state | Lot quantity, grade, moisture, storageQuality, wetHoldingHours, ledger. |
| Observation/alert | Wet/silo notices, harvest-moisture view. |
| Recovery action | Dry/aerate, sell early, divert. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `harvest.ts#combineLossFromSettings` (:355-413), `#sproutDamagePctForHarvest` (:630); `harvest-moisture.ts#moistureCoupledHarvestLossPct` (:373); `timing-curves.ts#shatterLossFactor` (:720); `drying.ts#grainNightShrinkLoss` (:721), `#mycotoxinRiskIndex` (:1331); `storage-logistics.ts#siloHeatingRisk` (:1050). |
| Evidence class | source-verified. Runtime not re-probed. |

## Bounds

- Combine rotor loss capped at 25%, cracked grain at 0.5; cracked > 0.08 forces sample grade.
- Moisture-coupled loss clamped 0-100 (0.4%/point wet, 0.5%/point dry below the shatter threshold, 0.3%/day delay).
- Generic shatter factor is floored at 0 by its formula and applied once.
- Oats is `storage_sensitive`: Night shrink x1.25; wet holding bounded by the catalog 120-168 h window; silo heating adds 0.2%/day only past the warm+wet+held gate; quantity floored at zero.
- Oats' 32 lb/bu test weight is the grade basis, so a low-quality stand legitimately falls to "light test weight"; no 56 lb/bu default is substituted (`grainTestWeightBand` reads the catalog profile).
