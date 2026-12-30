# Gate 3 — Progressive and bounded

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Pass.** Losses worsen monotonically with elapsed time and are clamped;
no instant reset heals a stand, bin or field. The only qualification is that the
default zoned planting path uses a different (not monotonic-error) late curve
than the calibrated one (F2), and the NAV mark ignores standing shatter (F3).

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 for rollover). Evidence class
`source-verified`; arithmetic below is source-derived.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | Same field/harvest/spray/storage tool set as Gate 1; `get_field_status`, `get_replant_advice`, `get_corn_mrtn_n_rate_band` readouts. |
| Registration / availability | Phase/domain-filtered by `availableToolsForState`; all cited tools are `'*'` or `M/A/E` and registered. |
| Handler | `createPlantingWorkOrder`/`createZonedPlantingWorkOrder`; `createHarvestWorkOrder`; `storageToolEntries`; `fieldWorkToolEntries`. |
| Engine mutation | `advanceCropStandTick` (GDD→stage, quality, `shatterPct`), `evaluateCropKillGates` (kill), `applyCropNutrientUptake` (N draw), `etWaterQualityFactor` (ET deficit), `diseaseInfectionPressure`/`advancePestPressure` (pest growth), `grainNightShrinkLoss`/`siloHeatingRisk`/`grainGradeAfterAging` (storage), `harvestedYield` (harvest), `effectiveGradeForLot` (sale). |
| Scheduler / Night caller | `runTick` agronomy system each phase; `market-system.ts` Night pass; `runSchedulerTick` completion. |
| Persisted state | `cropStand.gddAccrued/stage/cumulativeQuality/shatterPct`; `soil` water/N; `weedSeedbank`; `compaction`; lot `moisturePct`, `quantity`, `grade`, `storageQuality`; `ledger`. |
| Observation / alert | `observe-alerts.ts` shatter/heat/infection/crust/storage alerts; `get_field_status` per-field values; `waterStressKyDiagnostics` / `etWaterQualityCounterfactual`. |
| Recovery action | `manage_storage` `aerate`/`dry`/`dry_batch`/`bait`; `spray_field`; `plant_field` replant; `irrigate_field`; `terminate_crop`. |
| Buyer / disposal gate | `effectiveGradeForLot`→`settledLotPriceCents`→`buildSettlementTicket`; `storagePestBuyerGate`. |
| Ledger / NAV settlement | `postLedgerEntry` (`storage`, `crop_protection`, `crop_sales`, `cash`), `computeNav`/`forcedLiquidationBreakdown`. |
| Exact source symbol | `src/farmbench/engine/phenology.ts#advanceCropStandTick`, `#daysPastMaturityForStand`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#standingShatterPct`, `#frostKillFactor`, `#calibratedPlantingYieldFactor`, `#plantingDateYieldFactor`, `#crustingEmergenceLossFraction`; `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#safeStorageMoisture`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#binMixingSpoilageShare`; `src/farmbench/engine/markets.ts#grainGradeAfterAging`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`. |
| Evidence class | `source-verified`; arithmetic computed by hand. |

## Bounded progression arithmetic (corn)

### Planting-date yield factor

- **Whole-field calibrated course** (`CALIBRATED_PLANTING_WINDOWS.corn`):
  optimal 110–125; late tier 131–140 at `0.005/day`; 141+ at `0.015/day`.
  - day 140 (May 20): `1 − 10×0.005 = 0.95`.
  - day 156 (Jun 5): `1 − (10×0.005 + 16×0.015) = 0.71`.
  - day 190: `1 − (0.05 + 50×0.015) = 0.20`; day 204: `0`.
  - Clamped to `[0,1]`.
- **Whole-field final planting** (`RMA_CROP_PROFILES.corn.finalPlantingDay = 151`):
  after day 151 `finalPlantingCoverage` returns `void_uninsured` and
  `FINAL_PLANTING_VOID_FACTOR = 0.7` multiplies `plantingFitness`. So day 156
  multiplies to `0.71 × 0.7 = 0.497` before seed/soil/rotation terms.
- **Zoned live path** (`plantZone` uses `plantingDateYieldFactor`, legacy
  `PLANTING_SLOPES.corn`): optimal day 121, early `0.004/day`, late `0.009/day`.
  - day 115 (Apr 25, catalog optimum start): `1 − 6×0.004 = 0.976`.
  - day 140 (May 20, catalog optimum end): `1 − 19×0.009 = 0.829`.
  - day 156 (Jun 5): `1 − 35×0.009 = 0.685`.
  - No final-planting 0.7 factor on the zoned path (F2).
- **Sensitivity**: `outsideCatalogWindowWarning` is advisory only; the yield
  effect is the persisted `plantingFitness` on the stand.

### Weather and kill gates

- `FROST_CROP_HARDINESS_C.corn = 2`; `frostKillFactor` = `1` at min ≥ 2 °C,
  then `1 − (2 − min)/2.2`; reaches `0` at `min = −0.2 °C`, which sets
  `deathCause:'frost'` and `stage:'failed'` (corn is not winter-hardened, so
  `slope = 2.2`). `frostBufferC(field)` and `FROST_GUARD_BUFFER_C` shift the
  effective minimum but cannot raise the stand above the published gate.
- `crustingEmergenceLossFraction`: 0 at ≤25 mm/48 h or non-loft soils; linear
  20% → 35% from 25 to 75 mm on loam/clay_loam. The result is folded into
  `fall`/`physicalQuality` and `emergence` population, so a second wet event
  compounds the quality and stand.
- `greenSnapFactor`: 1 at wind ≤90, to floor 0.6 at 150 km/h for vegetative crops.
- Flowering heat: corn threshold 32 °C, loss 5–10%/hot-day, lethal at ≥38 °C
  (1 day) → `stage:'failed'`. `floweringHotDays` resets when a day is not above
  the threshold, so heat losses do not heal but only count consecutive hot days.
- Water: `WATER_STRESS_KY.corn` = overall 1.3, `V6_V12` 0.4, `VT_R1` 1.5,
  `R2_R5` 0.8. `etDeficitYieldFactor` = `1 − Ky × (1 − ETa/ETm)`, floored at 0.
  The 1.5 tasseling Ky makes drought there the most damaging stage (25% ET
  deficit at VT → `1 − 1.5×0.25 = 0.625`).
- N: `nitrogenStressFactor` is `clamp(N supply ratio, 0, 1)`; corn's N
  reference is 148 lb/ac; the N pool is debited by `applyCropNutrientUptake` and
  `settleCropNutrientsAtHarvest` is capped by the available soil pool.

### Harvest-timing degradation

- `standingShatterPct(days) = round((1 − shatterLossFactor(20, days))×10000)/100`
  → at 20% standing moisture: `0.4 × daysStanding %`, capped at 100%
  (daysStanding ≥ 250).
- The persisted stand field is `max(previous, new)` and is only recomputed after
  `stage === 'mature'`; it never decays.
- At harvest `calibratedShatterFactor` uses the same curve with actual moisture
  (`dryness = max(0, 20−moisture)/20`); `moistureCoupledHarvestLossPct` adds
  `2% base + 0.4 × (moisture−15) + 0.5 × dryness + 0.3 × daysDelayed`, capped
  at 100%. So delayed wet corn loses in both `harvestLossPct` and shatter.
- `harvestDaysDelayed` is computed from the stand's persisted GDD-history
  maturity crossing, not from the clock-year reset, so it compounds across a
  year boundary.

### Storage degradation

- `grainNightShrinkLoss`: `wetHoldingLimitHours` present → `wetBinSpoilageBu`;
  `stagedOutdoor` → open-air; un-prepped bin → `grainQualityDecayBu`;
  prepped bin → `binSpoilageLossBu` at the `0.6` prepped / `0.45` baited
  multipliers. Corn is `storage_sensitive`, so the loss is additionally ×1.25.
- Wet bin rate `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` with up to 24 hours per
  Night; `SILO_HEATING_GRAIN_THRESHOLDS` (20% moisture, 20 °C, 24 h) triggers
  `siloHeatingLossBu` (a real bushel loss) plus `NOTICE-SILO-HEATING`.
- `mycotoxinRiskIndex` is `min(100, max(0, (moisture−14) × (temp−10) × hours ×
  coefficient))` combined with field DON; at ≥50 (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`)
  `effectiveGradeForLot` returns `sample` at every outward path.
- `grainGradeAfterStorageDays` ages `storage_sensitive` lots at 1.5× days:
  US No. 1 → US No. 2 at 60 effective days, US No. 3 at 120, sample at 240.

## Monotonicity checks

- **Planting**: the factor is a non-increasing function of late planting day;
  `clamp` prevents negative yield.
- **Standing shatter**: strictly non-decreasing with `daysStanding`; stored
  `max` prevents a later tick from erasing prior loss.
- **Storage**: quantity and wet hours accumulate; grade only degrades
  (`worstGrade`, `grainGradeAfterAging`, `effectiveGradeForLot`). Recovery
  (`dry`, `aerate`) removes moisture and resets the relevant clock, but cannot
  restore already-removed bushels or upgrade an already-aged grade except via
  the explicit `grainGradeAfterDrying` rule.
- **Split risks**: no double-count of shatter: `standingShatterPct` uses 20%
  moisture and the harvest curve uses actual moisture plus delay; the
  settlement applies once from the same maturity history.

## Gaps relative to the gate

- The zoned curve differences in F2 are a calibration/coverage inconsistency,
  not a non-monotonic loss.
- `growingCropValueCents` (F3) is the only place where a loss fails to progress:
  elapsed standing shatter does not reduce the NAV mark.
- A `plant` order that is *early* outside Apr 15 has no calibrated penalty on
  the whole-field path (only the legacy slope on zones); this is part of F2.
- `corn` harvest has no catalog-window gate (F4), so past Nov 10 only the
  generic delay/shatter and moisture curves progress the loss.
