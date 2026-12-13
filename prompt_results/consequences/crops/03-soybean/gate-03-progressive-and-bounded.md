# Gate 3 - Progressive and bounded (soybean)

**Verdict: Pass.** Soybean losses are monotone in exposure and clamped at both
ends; quantity settlement is integer bushels after each Night pass.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Combine settings on `harvest_field` (ground speed, cylinder/concave, fan, rotor, sieve), storage/aeration orders, `store_grain`. |
| Registration and availability predicate | `registry-work-order-harvest.ts#createHarvestWorkOrder` parses settings through the bounded envelope; `harvest.ts#combineLossFromSettings` (:355). |
| Handler | `crop-completion-harvest.ts` harvest branch; `market-system.ts` Night storage pass (:600-720). |
| Engine mutation | Harvest loss and shatter reduce `harvestedYieldPerAcre`; Night shrink/heating reduce lot quantity; grade ages. |
| Scheduler/Night caller | `market-system.ts` Night (`grainNightShrinkLoss`, `siloHeatingLossBu`), `tick.ts#runTick`. |
| Persisted state | Lot quantity, grade, moisture, wetHoldingHours, grainTemperatureC, storageQuality, ledger debits, NAV. |
| Observation/alert | `observe-views.ts` shatter/moisture view (:2502-2510); `NOTICE-WET-LIMIT`, `NOTICE-SILO-HEATING` (`market-system.ts`); grade aging. |
| Recovery action | Dry/aerate (`manage_storage`), sell early, feed diversion. |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket` shrink/dockage lines (:943-968). |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `calibrated-weather.ts#soybeanShatterBushelsPerAcre` (:558), `#soybeanEmcMoisturePct` (:540); `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` (:269), `#moistureCoupledHarvestLossPct` (:373); `harvest.ts#combineLossFromSettings` (:355); `drying.ts#grainNightShrinkLoss` (:721), `#mycotoxinRiskIndex` (:1331); `storage-logistics.ts#siloHeatingRisk` (:1050), `#siloHeatingLossBu` (:1155). |
| Evidence class | source-verified. Runtime not re-probed. |

## Bounds and progression

- **Shatter:** below 11% moisture, `soybeanShatterBushelsPerAcre` loses 0.5
  bu/ac per moisture point. The harvest caller floors the factor at 0.5
  (`crop-completion-harvest.ts` :589-601), so the calibrated curve can never
  erase more than half the lot through this leg.
- **Wet/delay loss:** `moistureCoupledHarvestLossPct` adds
  0.4%/point above safe moisture, 0.3%/day delay and is clamped to 0-100.
- **Combine:** rotor loss is clamped to 25%, cracked grain to 0.5
  (`combineLossFromSettings` :405-406); cracked > 0.08 forces `sample` grade
  (`crop-completion-harvest.ts` :1263).
- **Storage:** soybean is `storage_sensitive`, so the Night shrink applies
  `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25` (`drying.ts` :613, :744-747).
  Wet holding is hourly and bounded by the catalog 72-120 h short-term window;
  silo heating adds a 0.2%/day bushel loss only while warm+wet+held past the
  gate. Every loss is `Math.round`ed and the lot is floored at zero
  (`market-system.ts` quantity `Math.max(0, ...)`).
- **Disease/pest:** `infectionPressure` is 0..1 and the soybean harvest branch
  feeds `diseaseSeverityYieldFactor`; it cannot exceed the stand's pressure.
