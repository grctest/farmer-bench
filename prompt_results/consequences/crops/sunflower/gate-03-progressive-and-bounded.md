# Gate 3 — Progressive and bounded

Re-verified against the current checkout on the audit date. **Verdict: Fully functional (source-verified).**

All sunflower degradation curves are monotone, clamped, and integer-rounded
before settlement.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `field_work` spray/harvest, `manage_storage` dry/aerate, `manage_bees`, `sell_*`. |
| Registration & availability predicate | `registry.ts`; phase-gated work orders. |
| Handler | `registry-work-order-*`, `registry/storage.ts`. |
| Engine mutation | `agronomy.ts` per-tick quality; `phenology.ts` `advanceStandDayWithClimate`; `crop-completion-harvest.ts`; `market-system.ts` Night. |
| Scheduler / Night caller | `tick.ts#runTick` (four phases per crop day); Night pass in `market-system.ts`. |
| Persisted state | `cumulativeQuality`/`qualityHistory`, `shatterPct`, `infectionPressure`, lot quantities/grades, `storageQuality.storageLossPct`, `wetHoldingHours`. |
| Observation / alert | Standing-shatter, bird-exposure, head-rot, frost, silo-heating notices. |
| Recovery action | Spray, dry/aerate, harvest, netting. |
| Buyer / disposal gate | `settledLotPriceCents`, `buildSettlementTicket`. |
| Ledger / NAV | Inventory value and `SILO_HEATING`/storage loss cents feed NAV through `computeNav`. |
| Source symbols | `timing-curves.ts#shatterLossFactor`, `#standingShatterPct`, `#frostKillFactor`, `#floweringHeatYieldFactor`; `wildlife.ts#birdDamagePctForExposure`; `crop-quality.ts#sclerotiniaTimingGrade`; `drying.ts#grainNightShrinkLoss`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`; `storage-logistics.ts#siloHeatingRisk`, `#binMixingSpoilageShare`; `storage-logistics.ts#binSpoilageLossBu`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`. |
| Evidence class | source-verified |

## Bounded curves (source arithmetic)

| Mechanism | Formula / cap | Bound proof |
|---|---|---|
| Bird exposure | `min(30, daysPastMaturity × 0.8 × (1 − nettingRemaining))` | `wildlife.ts#birdDamagePctForExposure` (cap 30%). Grade `US No. 2` at ≥ 20%. |
| Standing shatter | `stand.shatterPct = max(old, 1 − shatterLossFactor(20, daysStanding))`; harvest delay factor floors at 0. | `timing-curves.ts#shatterLossFactor` (`max(0, 1 − d·(0.004 + dryness·0.01))`). |
| Frost | `max(0, 1 − (0 − Tmin)/2.2)`; kill at Tmin ≤ −2.2 °C (non-mature). | `timing-curves.ts#frostKillFactor`; `crop-kill-gates.ts`. |
| Flowering heat | `1 − 0.03·hotDays` (sunflower 2–4% band midpoint 3%); kill at >40 °C; `floweringHotDays` resets when tMax ≤ 36. | `timing-curves.ts#FLOWERING_HEAT_RULES.sunflower`; built in `floweringHeatYieldFactor`. |
| Sclerotinia | diseaseFactor ≤ 1; unsprayed p ≥ 0.55 → 0.60 + sample; 0.3–0.55 → 0.85 + US No. 2; sprayed → ≥ 0.9. | `crop-quality.ts#sclerotiniaTimingGrade`; `sclerotiniaHarvestSettlement`. |
| Moisture harvest loss | `0.4%/pt above safe (10%) + 0.3%/day delay`; `clampHarvestLossPct` 0–100 | `harvest-moisture.ts#moistureCoupledHarvestLossPct`. |
| Night shrink | `storage_sensitive` ×1.25; oilseed lb→bu at 30 lb/bu; heat loss `0.002 × qty` per night | `drying.ts:803-831`; `market-system.ts:694-710`; `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25`. |
| Self-heating | oilseed thresholds moisture > 15, temp > 15 °C, hours > 12 | `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`. |
| Grade ageing | `storage_sensitive` ages at 1.5× days; US No. 1 → US No. 2 at 60 d, US No. 3 at 120 d, sample at 240 d | `crop-quality.ts#grainGradeAfterStorageDays`. |
| Bin mixing | `min(0.25, (spread − 2)·0.04)` extra share | `storage-logistics.ts#binMixingSpoilageShare`. |

All quantities are rounded to integer units/cents in `harvestToInventory`,
`settledLotPriceCents`, `buildSettlementTicket` and `grainNightShrinkLoss`.
