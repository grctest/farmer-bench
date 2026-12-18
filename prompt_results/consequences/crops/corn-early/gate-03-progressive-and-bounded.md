# Gate 3 — Progressive and bounded (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon;
730-day horizon for the year-boundary assertions.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | Delaying or skipping work is expressed by not calling `harvest_field`/`spray_field`/`manage_storage`, or by calling them late; `plant_field` with a late day; `end_day` to advance time (`clock.ts#clockToolEntries`). |
| Registration and availability predicate | `registry.ts#availableToolsForState`; harvest/storage tools `M/A/E`, reads `*`. |
| Handler | Agronomy per-tick pass `agronomy.ts#createAgronomySystem`; Night storage `market-system.ts#createMarketSystem`; harvest `crop-zone-commit.ts#settleZonedHarvest` / `crop-completion-harvest.ts#applyHarvestCompletion`. |
| Engine mutation | Daily quality product on the stand (`phenology.ts#dailyQualityProduct`, `#seasonQualityIndex`), cumulative quality, shatter, infection pressure, lot shrink and grade. |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `market-system.ts` Night block (lines 518–775). |
| Persisted state | `gddAccrued`, `cumulativeQuality`, `qualityHistory`, `shatterPct`, `infectionPressure`, `frostDamagePct`, lot `quantity`/`valueCents`/`grade`/`storageQuality.storageLossPct`. |
| Observation/alert | Frost ≥20%, infection ≥0.5, standing shatter ≥5%, silo-heating notice, wet-holding-limit notice (`observe-alerts.ts`; `market-system.ts`). |
| Recovery action | Spray before the window closes, harvest before shatter grows, dry/aerate before mycotoxin, isolate a wet lot. |
| Buyer/disposal gate | `effectiveGradeForLot` (`drying.ts`) caps the grade at every outlet; `settledLotPriceCents` prices it; refused lots pay zero plus a disposal cost. |
| Ledger/NAV settlement | Night `postMarketRealizedLoss` for `storage`/`heating`; harvest value on the lot; NAV growing/inventory buckets. |
| Exact source symbol | `dailyQualityProduct`, `seasonQualityIndex`, `standingShatterPct`, `harvestShatterFactor`, `moistureCoupledHarvestLossPct`, `grainNightShrinkLoss`, `siloHeatingLossBu`, `binSpoilageLossBu`, `effectiveGradeForLot`. |
| Evidence class | source-verified. |

## Monotonicity and clamps

| Channel | Worsens with exposure? | Clamp / integer rule |
|---|---|---|
| Water/heat/frost stress | Yes — the daily quality product is geometric, so one failed channel drags the stand down (`phenology.ts#dailyQualityProduct`) | Each channel bounded 0..1; physical quality clamped 0..1 (`agronomy.ts` lines 1850–1853) |
| Frost injury | Yes as the minimum falls below hardiness (`timing-curves.ts#frostKillFactor`, slope 2.2 °C for tender tissue) | `gradedFrostFactor` clamped 0..1 |
| Disease | Yes with wetness, canopy, inoculum and degree days (`pests.ts#diseaseInfectionPressure`) | Pressure 0..1; loss `1 − pressure × maxYieldLossPct` (`yield.ts#diseaseSeverityYieldFactor`) |
| Standing shatter | Yes with days standing after maturity (`timing-curves.ts#standingShatterPct` → `shatterLossFactor`) | Floor 0; moisture basis fixed at 20% to avoid double counting |
| Harvest moisture/loss | Yes above safe moisture, below dry-shatter, and with delay (`harvest-moisture.ts#moistureCoupledHarvestLossPct`) | Loss share clamped; harvested bushels rounded |
| Wet-bin / bin shrink | Yes with hours, moisture spread and storage sensitivity (`drying.ts#grainNightShrinkLoss`, ×1.25 for `storage_sensitive`) | `binSpoilageLossBu` caps at lot quantity; cumulative stored-quality loss capped 0.95 |
| Mycotoxin | Yes with moisture × warmth × hours (`drying.ts#mycotoxinRiskIndex`) | Index 0..100; `sample` at ≥50 |
| Silo heating | Yes with moisture >20%, temp >20 °C and hours >24 (`storage-logistics.ts#siloHeatingRisk`) | One-night loss rate 0.002/day |

Discrete grain quantities stay whole bushels: `markets.ts#assertSaleAmounts`
requires a non-negative integer for non-mass units; lot quantities are rounded at
mint (`harvestToInventory`). Mass units (kg/lb/L) keep fractions by design.

## Why the gate is Partial, not Pass

1. **The hybrid's calibrated late-planting curve does not settle on the default
   path.** `crop-zones.ts#plantZone` prices `plantingDateYieldFactor` (legacy
   slope, optimum Jan day 115, 0.012/day late) while the design authority and the
   whole-field path use `calibratedPlantingYieldFactor` (`corn_early` optimum
   105–125, 0.005/day from 126, 0.015/day from 141). Finding F2.
2. **Final-planting coverage void and unharvested carry-over are not applied on
   the zoned path.** `crop-completion.ts#applyPlantCompletion` prices
   `FINAL_PLANTING_VOID_FACTOR` (0.7) and `unharvestedCarryoverFitnessFactor`;
   the zoned commit has no equivalent. Finding F3.
3. **Disease pressure is not priced into the zoned harvest lot.** Finding F4.
4. **The hybrid has no population replant trigger**, so crusting loss is
   recorded but not priced through the replant path. Finding F6.
5. **Frost hardiness is inverted between the hybrid and full-season corn**
   (2 °C vs default 0 °C). Finding F1.

Everything else in the table is bounded and progressive. Evidence:
source-verified.
