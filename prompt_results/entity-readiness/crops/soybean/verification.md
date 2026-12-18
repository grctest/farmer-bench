# Verification ledger - soybean

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. Evidence classes: source-verified (SV) by direct
read of current `src/`/catalog; committed-artifact (CA); runtime-probed (RP) - **none, not
authorized**; historical (H).

## 1. Symbols named by the prompt

| Symbol | Status | Evidence |
|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | present, live (glob + filename=id + Ajv) | SV |
| `catalog/schemas.ts#CROP_IDS` | present, includes `soybean` | SV |
| `catalog/seed-populations.ts#seedPopulationForCrop` | present, live at catalog load; 140,000 seeds/ac accepted in 90k-220k band | SV |
| `engine/varieties.ts#VARIETIES#varietiesForCrop` | present; 2 soybean varieties | SV |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | present; `ip_soybean` 50 c, `high_oleic_soybean` 75 c | SV |
| `engine/phenology.ts#createCropStand` | present, live at planting | SV |
| `#stageForGdd` | present, live | SV |
| `#advanceStandDayWithClimate` | present but **no caller** | SV (SOY-12) |
| `#effectiveGddForDay` | present, live via `quarterlyCropGdd` | SV |
| `#photoperiodFactor` | present; only long-day stands use it (soybean day-neutral) | SV |
| `#vernalizationProgress` | present; winter wheat only | SV |
| `#dailyQualityProduct` | present, live at Night close | SV |
| `#predictedFloweringDayFor` | present, live in stand create/update and status; advisory | SV |
| `engine/timing-curves.ts#PLANTING_SLOPES` | soybean optimum DOY 148, 0.003/0.007, 10 C | SV |
| `#plantingDateYieldFactor` | present; soybean settles on the calibrated curve instead | SV |
| `#soilTemperatureGate` | present; live in the zone planting path | SV |
| `#CALIBRATED_PLANTING_WINDOWS` / `#calibratedPlantingYieldFactor` | soybean 140-156 optimal, late tiers 157-166 / 167+ | SV |
| `#FINAL_PLANTING_DAYS` / `#finalPlantingCoverage` / `#FINAL_PLANTING_VOID_FACTOR` | soybean 166; void factor 0.7 | SV |
| `engine/yield.ts#WATER_STRESS_KY` | soybean `{overall 0.85, R1_R2 0.5, R3_R5 1.1}` | SV |
| `#waterStressFactor` | present; **advisory, no production caller** by its own comment | SV |
| `#nitrogenStressFactor` | present, live in `applyCropNutrientUptake` | SV |
| `engine/timing-curves.ts#floweringHeatYieldFactor` | present, live via kill gates | SV |
| `engine/crop-quality.ts#rotationPathogenPressure` | present, live in `refinedRotationQualityFactor` | SV |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | present, live in the tick | SV |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | present, live through `nutrientDemandForGddInterval` | SV |
| `#betaUptakePeak` | present, live in the uptake profile readout | SV |
| `engine/harvest.ts#harvestToInventory` | present; single lot-mint choke point | SV |
| `#combineLossFromSettings` | present, live | SV |
| `#applyCombineLoss` | **absent** | SV (SOY-13) |
| `#headerMismatchOutcome` / `#rockIngestionOutcome` | present, live | SV |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | present; calibrated wrapper is the live harvest path | SV |
| `#moistureCoupledHarvestLossPct` | present, live | SV |
| `engine/harvest.ts#drydownMoisture` | present; reaches observation/preview only | SV |
| `#moistureDiscountCents` | present; observation + elevator buyer terms; the elevator explains it is not charged | SV |
| `engine/timing-curves.ts#shatterLossFactor` | present; non-soybean settlement path | SV |
| `#lodgingLossFactor` | present; **advisory only**, live path is `yield.ts#lodgingStressFactor` | SV |
| `engine/crop-quality.ts#grainGradeAfterDrying` | present, live in `dry_batch` | SV |
| `engine/drying.ts#safeStorageMoisture` | present, live | SV |
| `#estimateDrying` | present, live | SV |
| `#planDryerBatch` | present, live (tool + Night dryer controller) | SV |
| `#mycotoxinRiskIndex` | present, live at sale/bin entry | SV |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | present, live in both Night aging writers | SV |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | present, live in Night shrink | SV |
| `#siloHeatingRisk` | present, live per lot | SV |
| `#advanceWetHoldingClocks` | present, live | SV |
| `engine/crop-quality.ts#specialtyCropEconomicsBand` | present; advisory band (guide) | SV |
| `engine/market-sale-paths.ts#settledLotPriceCents` | present; used by spot, elevator, direct, specialty, flowers, lease, livestock | SV |
| `engine/elevator.ts#buildSettlementTicket` | present, live at elevator settlement | SV |
| `tools/registry.ts#exportToolSchemas` | present, live | SV |
| `engine/observe.ts#buildObservation` | present, live | SV |
| `engine/tick.ts#runTick` | present, live | SV |
| `engine/ledger.ts#postLedgerEntry` | present, live | SV |
| `engine/scoring.ts#scoreFarmRun` | present, live | SV |
| `engine/state/invariants.ts#assertStateInvariants` | present; enforced in tick, dispatcher, scheduler, effects, persistence | SV |

## 2. Soybean-specific values verified

| Claim | Verified value | Evidence |
|---|---|---|
| Catalog id / display name | `soybean` / `Soybeans` | CA |
| GDD basis | base 10, upper 30, 1,200 C-days, season, no vernalization | CA |
| Planting window | May 10-Jun 25, optimal May 20-Jun 5 | CA |
| RMA final planting day | 166 | SV |
| Harvest window | Sep 25-Nov 15 | CA |
| Yield ceiling | 70 bu/ac (base of potential, not a hard bound) | CA/SV (SOY-01) |
| Spot reference | 1,150 c/bu catalog; 1,200 code fallback | CA/SV |
| Seed population | 140,000 seeds/ac; final stand 0.875 | CA/SV |
| Test weight | 60 lb/bu (handling class **grain**) | CA |
| Safe storage | 11-13% (max 13) | CA |
| Ideal harvest | 13% | CA |
| Severe moisture | 18% | CA/SV |
| Shrink | 3%/pt | CA/SV |
| N reference / credit | 30 / 40 lb/ac | CA |
| Pollination effect | light (0.25), 0.25 hives/ac | CA/SV |
| Special flags | row, stubble, pollination_dependent, storage_sensitive | CA/SV |
| Soybean shatter | 0.5 bu/ac per point below 11%, capped at 50% | SV |
| Ky curve | 0.85 overall, 0.5 R1-R2, 1.1 R3-R5 | SV |

## 3. Prompt-versus-reality discrepancies recorded

1. The prompt calls soybean a "60 lb/bu oilseed profile"; the catalog handling class is
   `grain`. Test weight is still 60 lb/bu and oilseed-only branches do not apply.
2. The prompt describes "the documented 0.5 bu/ac shatter loss" as a late-harvest penalty; the
   implemented rule is 0.5 bu/ac per moisture point below 11%, and the day-based standing
   shatter is advisory only.
3. The prompt expects the "70 bu/ac ceiling" to bound the lot; it is the base of the potential
   and zone factors up to 200% can exceed it (SOY-01).
4. The prompt names `applyCombineLoss`; it does not exist (SOY-13).
5. The prompt expects the 40 lb/ac credit to be applied "to a following crop after
   soybean/alfalfa/cover_mix"; the engine banks it on the harvested soybean field (alfalfa and
   cover credits flow through fixation/termination and advisory rotation credits).
6. The prompt expects the 18% severe gate and 3%/pt shrink at every outlet; the specialty and
   direct outlets omit shrink/drying and the specialty outlet omits the storage-mycotoxin cap
   (SOY-02, SOY-03).
7. The prompt expects `get_field_status` to publish shatter; it does not (SOY-09).

## 4. Prior-report status (historical only)

The previous soybean submission in this folder claimed SB-01..SB-04. Re-derived against
current source: SB-02 (legume +2% vs -0.05) and SB-03 (0.875 stand not reaching yield) are no
longer reproducible - `refinedRotationQualityFactor` grants x1.02 and
`applyPlantCompletion`/`plantZone` fold the 0.875 stand fraction into yield potential. SB-01
(low-confidence provenance) and SB-04 (no dedicated soybean economic lane) remain consistent
with current source, and SB-04 is why the economic verdict stays "not established". Nothing
was re-reported as open on the prior report's say-so.

## 5. Evidence limitations

- No runtime probe was authorized: no dispatcher call, tick or season was executed, so no path
  is claimed to succeed at runtime. Source arithmetic can prove an impossibility (e.g. the
  ceiling exceedance) but not runtime success.
- Magnitudes are low-confidence catalog estimates; `confidence: low` provenance is surfaced,
  not calibrated.
- The fixed-seed 365-day run, second season and four guard paths are specified in the stage
  documents but **not executed**, so repeatability and profitability are unproven.
- Subagent reconnaissance was used to widen the search; every finding above was re-checked in
  current source before being reported.
