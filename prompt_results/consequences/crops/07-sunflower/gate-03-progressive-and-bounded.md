# Gate 3 - Progressive and bounded

Verdict: **Functional.** Sunflower damage accumulates with exposure and is
clamped, then settles in integer pounds/cents. The weakest link is that oilseed
mould/heating risk begins at grain-generic moisture thresholds rather than the
catalog safe band (F8).

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage` (`store_grain`, `aerate`), `sell_spot`, `settle_specialty_contract` |
| Registration and availability predicate | `availableToolsForState`; no sunflower-specific gate |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts` handlers; `market-system.ts` Night block |
| Engine mutation | Stand quality and bird damage; lot quantity, moisture, grade, `storageQuality.storageLossPct`, `heatDamageApplied`, co-storage risk indexes |
| Scheduler/Night caller | `market-system.ts#createMarketSystem` (Night); `agronomy.ts#createAgronomySystem` (daily) |
| Persisted state | `stand.birdDamagePct`, lot `quantity`/`valueCents`/`grade`/`storageQuality`, `coStoredMateRiskIndexes` |
| Observation/alert | bird alert, silo-heating notice, wet-holding limit notice, grade aging |
| Recovery action | harvest earlier, netting, aeration, disposal |
| Buyer/disposal gate | `drying.ts#effectiveGradeForLot`; `market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `postMarketRealizedLoss` (storage/heating) in `market-system.ts`; NAV recompute |
| Source symbols | `wildlife.ts#birdDamagePctForExposure`, `#BIRD_DAMAGE_MAX_PCT` 30, `#BIRD_DAMAGE_PCT_PER_DAY` 0.8; `timing-curves.ts#shatterLossFactor`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `drying.ts#grainNightShrinkLoss`, `#mycotoxinRiskIndex`; `storage-logistics.ts#siloHeatingRisk`, `#SILO_HEATING_LOSS_RATE_PER_DAY` 0.002 |
| Evidence class | source-verified; committed-artifact for the catalog bands |

## Progressive curves (source-derived)

| Loss | Formula / anchor | Bound |
|---|---|---|
| Bird damage | `daysPastMaturity x 0.8 x (1 - netting)` | 0..30% |
| Generic shatter | `max(0, 1 - daysDelayed x (0.004 + dryness x 0.01))`, dryness = `max(0,20-moisture)/20` | floor 0 |
| Moisture-coupled harvest loss | 0.4 pts per point above safe (8-10% for sunflower), 0.3 per delayed day, base loss | clamped by helper |
| Night shrink | one canonical per-lot curve on bushel-equivalent, converted back to pounds; `storage_sensitive` multiplier 1.25 | proportional, integer pounds |
| Silo heating | oilseed gate: moisture > 15%, temp > 15 C, wet hours > 12; loss 0.002/day | bounded by lot quantity |
| Mycotoxin index | `min(100, wetness x warmth x coefficient x hours)`; coefficient raised by profile (15/safeMax, 50/testWeight) | 0..100; sample at 50 |
| Grade aging | `grainGradeAfterAging` / `advanceStoredCropQuality` | cumulative loss cap 0.95 |

## Stage-specific effects

- Flowering heat: `FLOWERING_HEAT_RULES.sunflower` (36 C, 2-4%/day, 1 hot day),
  folded into thermal quality and the flowering-heat kill gate.
- Water at seed fill: catalog declares `seed fill` as the peak, but
  `WATER_STRESS_KY.sunflower` only carries `overall` 0.85 and `flowering` 1.15.
  See prior finding U1 (still open) - the documented seed-fill peak receives the
  shallower overall Ky.

## Gap

`mycotoxinRiskIndex` computes wetness from a hard-coded 14% baseline and
`SILO_HEATING_OILSEED_THRESHOLDS` starts at 15%, while the catalog safe band for
sunflower is 8-10%. A 12% sunflower lot - above safe storage - accrues neither
heating nor mould risk, so a warm damp lot between 10% and 15% only pays generic
shrink. Filed as F8.
