# Gate 3 — Progressive and bounded (barley)

Verdict: **Partial.** Shatter, storage shrink, bin mixing and DON are progressive and clamped; protein is a one-shot derived value; germination decay does not progress on malting/feed lots.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field` (skip), `manage_storage` (`store`, `dry_batch`, `aerate`), `sell_spot`/`settle_elevator` (read the decay). |
| Registration / availability predicate | Phase-gated only. |
| Handler | Harvest `createHarvestWorkOrder:233`; storage `src/farmbench/tools/registry/storage.ts:1225-1474`; sale `logistics.ts#settle_elevator:1406`. |
| Engine mutation | Standing shatter `src/farmbench/engine/phenology.ts:804-817`; harvest shatter `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor:360`; Night shrink `src/farmbench/engine/drying.ts#grainNightShrinkLoss:726`; mixing `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare:1217`; mycotoxin `src/farmbench/engine/drying.ts#mycotoxinRiskIndex:1330`. |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:602-775` (every Night); stored-quality `src/farmbench/engine/agronomy.ts:2194-2201`. |
| Persisted state | `stand.shatterPct`, lot `quantity`/`valueCents`/`grade`/`storageQuality.storageLossPct`, `wetHoldingHours`, `coStoredMateRiskIndexes`. |
| Observation / alert | Standing-shatter alert `src/farmbench/engine/observe-alerts.ts:1380-1397`; SILO_HEATING notice `market-system.ts:690-699`; storage status `grainTemperatureC` basis. |
| Recovery action | Cut now; dry/aerate; isolate the wet lot (CO_STORAGE_ISOLATION_COST_CENTS). |
| Buyer / disposal gate | `settlementGradeCapForLot` (`src/farmbench/engine/crop-quality.ts:2693`) and `settledLotPriceCents:476`. |
| Ledger / NAV settlement | `postMarketRealizedLoss:143`; inventory value write-down; NAV `computeNav`. |
| Exact source symbol | `src/farmbench/engine/timing-curves.ts#shatterLossFactor:699`, `#standingShatterPct:727`; `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu:1245`; `src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days:2191`. |
| Evidence class | **Source-verified**. |

## Bounds verified

- Standing shatter is `1 − shatterLossFactor(20%, days)` as a percent, monotone in days and floored at 0 by the factor (`timing-curves.ts:699-737`).
- Night shrink is integer bushels (`Math.round` in `grainQualityDecayBu:992-1015`), the mixing share is capped at 0.25 (`storage-logistics.ts:1217-1223`), and cumulative storage loss is capped at 0.95 (`crop-quality.ts:1518`).
- DON/mycotoxin is clamped 0–100 (`crop-quality.ts:1915-1927`), and germination decay is floored at 0 (`:2202-2213`).
- Barley's `storage_sensitive` identity applies a 1.25× Night spoilage multiplier (`drying.ts:618,750-756`) and 1.5× grade-aging days (`crop-quality.ts:2838-2863`).

## What does not progress

- Protein does not drift over time; it is recomputed when a fertiliser pass completes and frozen in `proteinInputs` (`crop-operations.ts:618-659`).
- Germination decay never runs for a `malting` or `feed` lot: `advanceStoredCropQuality` returns inside the malting/feed regrade branch (`crop-quality.ts:1522-1543`) before `decayedGerminationPct` (`:1557-1567`). At sale, `cropQualityRefusal` computes decay with `holdingDays` supplied by no caller (`market-sale-paths.ts:203-231`), so the elapsed-days term is always zero (`crop-quality.ts:2374-2394`).
- The `overheated` input requires `lot.heatDamageApplied`, which needs a drying air temperature above 60 °C; the persisted dryer air temperature has no public setter and defaults to 60 °C (`drying.ts#effectiveDryingAirTempC:1920-1928`), and the helper `dryingHeatShare` has no caller (`tools/registry/infrastructure.ts:117`).
