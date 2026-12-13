# Gate 3 - Progressive and bounded (sorghum)

**Verdict: Pass.** Losses grow with ET deficit, heat, moisture and storage exposure and are clamped; settlement is integer.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Irrigation orders, harvest combine settings, storage/drying orders. |
| Registration and availability predicate | Harvest work-order registry; bounded combine envelope. |
| Handler | `crop-completion-harvest.ts`; `market-system.ts` Night. |
| Engine mutation | Water/heat/frost quality loss; harvest loss; lot shrink and grade aging. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` Night. |
| Persisted state | Quality history, lot quantity/grade/moisture, storageQuality, ledger. |
| Observation/alert | Ky diagnostics, wet/silo notices, harvest-moisture view. |
| Recovery action | Irrigate, dry/aerate, sell early, divert. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `yield.ts#etDeficitYieldFactor` (:308-330), `kyForCropStage` (:294); `harvest.ts#combineLossFromSettings` (:355-413), `#sproutDamagePctForHarvest` (:630); `harvest-moisture.ts#moistureCoupledHarvestLossPct` (:373); `timing-curves.ts#shatterLossFactor` (:720); `drying.ts#grainNightShrinkLoss` (:721), `#mycotoxinRiskIndex` (:1331); `storage-logistics.ts#siloHeatingRisk` (:1050). |
| Evidence class | source-verified. Runtime not re-probed. |

## Bounds

- **Drought:** `1 - Y/Ym = Ky * (1 - ETa/ETm)` with Ky 0.65; the factor is
  clamped to [0,1] by the deficit relation, so a complete ET failure still
  cannot make yield negative. The same site on corn uses Ky 1.3 - a strictly
  larger loss for the same deficit.
- **Heat:** sorghum tolerates up to 38 C; above it 2-4%/day, with the shared
  minimum-hot-day rule.
- **Frost:** graded `frostKillFactor` (tender slope) then a failed stand.
- **Harvest/storage:** combine rotor loss 25%, cracked 0.5; moisture-coupled
  loss 0-100; shatter curve floored at 0; storage-sensitive Night multiplier
  1.25; wet holding bounded by the 24-36 h catalog window; silo heating
  0.2%/day past the gate; quantity floored at zero.
