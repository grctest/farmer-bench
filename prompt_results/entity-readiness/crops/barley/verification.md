# Verification ledger — barley (spring type)

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree. Method:
`rg` occurrence counts across `src/farmbench`, direct source reads and `lat.md`
reads. No runtime probe was executed. Evidence class for every row is
`source-verified`.

## Design documents read

`README.md`, `CHANGELOG.md`, and `lat.md/`: `crops.md`,
`crop-operations.md`, `land-water.md`, `weather.md`,
`nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
`marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`. (`plans/new_info.md` was
consulted only for the documented protein-spec discrepancy, F-08.)

## Section 4 anchor table (prompt-named)

`occ` = identifier occurrences in `src/farmbench` (declaration included).

| Anchor | File | Symbol | occ | Live caller? |
|---|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | 5 | yes (`catalog/loader.ts`) |
| `catalog/crops.ts#findCropDefinition` | yes | yes | 12 | yes (registry reads) |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | 22 | yes |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | 9 | yes (`registry-work-order-planting.ts`) |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | 20 | yes (`observability.ts`, `input-market.ts`, `market-system.ts`) |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | 17 | yes (`work-order-planning.ts`) |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | 5 | yes (`crop-zones.ts`, `observe-alerts.ts`) |
| `engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | 3 | yes (`crop-zones.ts`) |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | 5 | yes (`work-order-planning.ts`) |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | 3 | yes (`crop-completion.ts`) |
| `engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | 10 | yes (`crop-completion.ts`) |
| `engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | 3 | yes (`crop-completion.ts`) |
| `engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | 3 | yes (`crop-completion.ts`) |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | 10 | yes (`crop-completion-harvest.ts`) |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | 19 | yes (`crop-completion-harvest.ts`, `market-sale-paths.ts`) |
| `engine/timing-curves.ts#MULCH_BONUS_CROPS` | yes | yes | 4 | yes (`crop-completion.ts`) |
| `engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` | yes | yes | 10 | yes (`crop-operations.ts`, `crop-completion-harvest.ts`, `observability.ts`) |
| `engine/crop-quality.ts#maltingBarleyQuality` | yes | yes | 9 | yes (`crop-completion-harvest.ts`, `specialty-contracts.ts`, `market-sale-paths.ts`, `crop-zone-commit.ts`) |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | 9 | yes (`agronomy.ts` / harvest settlement) |
| `engine/phenology.ts#createCropStand` | yes | yes | 11 | yes (`crop-completion.ts`) |
| `engine/phenology.ts#gddForDay` | yes | yes | 21 | yes (`agronomy.ts`) |
| `engine/phenology.ts#stageForGdd` | yes | yes | 16 | yes |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | 1 | no (test-only; `advanceCropStandTick` is live, occ 10) |
| `engine/phenology.ts#effectiveGddForDay` | yes | yes | 6 | yes (`agronomy.ts`, `crop-zones.ts`) |
| `engine/phenology.ts#photoperiodFactor` | yes | yes | 12 | yes (`agronomy.ts`) |
| `engine/phenology.ts#dailyQualityProduct` | yes | yes | 8 | yes (`agronomy.ts`) |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | 8 | yes (`yield.ts#etDeficitYieldFactor`) |
| `engine/yield.ts#waterStressFactor` | yes | yes | 11 | advisory only (documented; live path is ET deficit) |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | 4 | yes (`agronomy.ts`) |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | 2 | yes (internal to `nutrient-demand.ts`) |
| `engine/nutrient-demand.ts#betaUptakePeak` | yes | yes | 2 | yes (internal to `nutrient-demand.ts`) |
| `engine/harvest.ts#harvestToInventory` | yes | yes | 11 | yes (`crop-completion-harvest.ts`) |
| `engine/harvest.ts#moistureDiscountCents` | yes | yes | 7 | yes (`harvest.ts#moistureSettlementPreview`, `settle_elevator`) |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | 2 | yes (`harvest-moisture.ts`) |
| `engine/drying.ts#estimateDrying` | yes | yes | 9 | yes |
| `engine/drying.ts#safeStorageMoisture` | yes | yes | 12 | yes |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | 23 | yes (`settle_elevator`, `effectiveGradeForLot`) |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | 5 | yes (`market-system.ts` Night) |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | 3 | yes (`drying.ts`) |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | 21 | yes (`storage.ts`, `drying.ts`) |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 | yes (spot, elevator, specialty, co-op, direct, lease) |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | 34 | yes |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | 13 | yes (`settle_elevator`, spot ticket) |
| `tools/registry.ts#exportToolSchemas` | yes | yes | 13 | yes |
| `tools/registry.ts#availableToolsForState` | yes | yes | 3 | yes |
| `engine/tick.ts#runTick` | yes | yes | 9 | yes |
| `engine/observe.ts#buildObservation` | yes | yes | 17 | yes |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 517 | yes |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 27 | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 29 | yes |

Additional prompt-named helpers verified:

`phQualityFactor` (6), `isTrafficable` (13), `soilTrafficabilityReason` (20),
`fertilizerNutrientApplication` (5), `settleCropNutrientsAtHarvest` (8),
`nitrogenStressFactor` (8), `dailyDenitrificationLossKgHa` (7),
`nutrientMassBalance` (4), `CRUSTING_EMERGENCE` (8),
`crustingEmergenceLossFraction` (7), `crustingStandFactor` (1, deprecated
wrapper), `replantTriggered` (5), `replantEconomics` (5),
`FLOWERING_HEAT_RULES` (25), `floweringHeatYieldFactor` (3),
`predictedFloweringDayFor` (3), `moistureCoupledHarvestLossPct` (16),
`drydownMoisture` (2), `checkMachineConfigure` (5), `headerCoversCrop` (14),
`COMBINE_SETTING_WINDOWS` (9), `combineRotorLossPct` (3),
`crackedGrainDockPct` (3), `headerMismatchOutcome` (4),
`rockIngestionOutcome` (8), `applyCropWorkOrderCompletion` (12),
`grainGradeAfterStorageDays` (5), `advanceWetHoldingClocks` (3),
`storageCapacityAvailable` (18), `grainNightShrinkLoss` (4),
`binSpoilageLossBu` (4), `aerationEquilibriumMoisturePct` (13),
`planDryerBatch` (11), `estimateFieldHarvestMoisturePct` (2).
`applyCombineLoss` is the machine-wear helper in `machinery-system.ts`; the
harvest combine-loss path is `harvest.ts#combineLossFromSettings` (see F-08).

## Barley catalog facts re-checked

- `src/farmbench/catalog/data/crops/barley.json`: id `barley`, name
  `Barley (spring type)`, GDD 4/28 °C, 1100 °C-days, `vernalization_included:
  false`, planting Mar 20–Apr 25 / optimum Mar 25–Apr 10, seed rate 90 lb/ac,
  typical final stand 0.85, `fs25_reference_seed_rate` 265 L/ha, harvest Jul
  5–Aug 10, yield ceiling 95 bu/ac, base feed bid 450 ¢/bu,
  `nitrogen_reference_lb_ac: 80`, flags `stubble_crop`, `storage_sensitive`,
  `straw_yielding`, seeding provenance `fs25_reference` (low confidence).
- `src/farmbench/catalog/data/grain-handling.json` barley profile: typical
  harvest 16–20%, ideal 12.5–13%, drying gate 13.5%, severe gate 15%, safe
  storage 12–13%, test weight 48 lb/bu, handling note 43 °C drying ceiling.
- `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `barley`;
  `seedPopulationForCrop` resolves 90 lb/ac via `SEED_POPULATION_BANDS`.
- `src/farmbench/engine/specialty-contracts.ts` programme `malting_barley`:
  premium 150 ¢/bu, protein 9–12.5%, moisture ≤13.5%, germination ≥95%,
  required documents, `requiresStewardshipAudit: true`.

## Notes

- Files/symbols checked: 87 anchors (52 in the section-4 table + 35 additional
  prompt-named helpers), 0 missing; 1 zero-caller prompt-named
  symbol (`advanceStandDayWithClimate`, documented test-only), 1 deprecated
  wrapper (`crustingStandFactor`).
- No claim of runtime success is made. All findings are static source
  derivations and must be confirmed by a fixed-seed dispatcher probe.
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | 3 |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | 37 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | 34 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes | 10 |
| `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes | 19 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | yes | 1 |
| `src/farmbench/engine/phenology.ts#advanceCropStandTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/catalog/crops.ts` — present
- `src/farmbench/catalog/schemas.ts` — present
- `src/farmbench/catalog/seed-populations.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-nutrients.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/elevator.ts` — present
- `src/farmbench/engine/harvest-moisture.ts` — present
- `src/farmbench/engine/harvest.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/nutrient-demand.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/specialty-contracts.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/timing-curves.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Summary

- Anchors checked: 47
- Missing anchors: 0
- Zero-caller anchors: 2
- Unexported anchors: 0
- lat.md references unresolved: 0

## Post-implementation verification (2026-12-29 fixes)

The source-only audit ledger above is preserved. After implementing F-01..F-08,
these checks were run against the current tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-barley-malting-report.test.ts` | 15 pass, 0 fail (new regressions F-01..F-07) |
| `bun test tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/engine/malting-barley-readiness.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-barley.test.ts` | 18 pass, 1 fail (pre-existing `calibratedSpringGrain` 4 vs 3, unrelated) |
| scoped `bunx tsc --noEmit -p tsconfig.tmp-barley.json` (touched files + new test) | exit 0 |
| `bunx biome check` on touched files | no errors (pre-existing warnings only) |
| `lat check md -- lat.md` | no broken links for added symbols; global `lat check` has 316 pre-existing unrelated errors |

New regression coverage in `tests/unit/entity-readiness/crops-barley-malting-report.test.ts`:

- F-01: `dry_batch` to 12.5% re-grades a feed barley lot to `malting`; spot quote carries the malting grade; out-of-spec moisture/protein stays feed; aged-out lots are not restored.
- F-02: on-time dry harvest stays ≥95% germination; a 14-day-late wet harvest falls below 95% and grades `feed`.
- F-03: `maxDryingAirTempCForCrop('barley') === 43`; 50 °C requires `overCeiling`; `dry_batch` at 50 °C marks heat damage and drops germination below the malting gate.
- F-04: pre-plant N on an empty field records `proteinInputs` and settles `malting`.
- F-05: the shared `maltingClaimForLot` / `maltingBarleyPriceAdjustment` makes spot and elevator agree on the dried in-spec lot.
- F-06: protein 11% scores above the 9% and 12.5% band edges.
- F-07: `get_field_status` on a barley stand reports `crop.finalPlantingDay === 125`.

Known pre-existing failure: `tests/unit/entity-readiness/crops-barley.test.ts` B-06 expects
`soilTempGatesC.calibratedSpringGrain` to be 3 while the current tree publishes 4 from
`CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC` in
`src/farmbench/tools/registry/observability.ts`. This is outside the eight findings.
