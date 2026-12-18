# Verification — `sunflower` audit

## Method

Source-first. Read the non-test Markdown files directly under `lat.md/` (crops, crop-operations,
catalog, catalog-domains, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor,
marketing-channels, events-markets, finance, tool-catalog, tool-domains, tool-plumbing, tools,
plus README/CHANGELOG and cross-links), then re-derived reality from current source by reading
files and following named symbols/callers with `grep`/`read`. `plans/` and `deferred/` were not
used to establish current status. No `bun test`, check chain, dispatcher probe or live provider
was run (operator constraint), and no subagent was spawned.

## Evidence-class legend

- **source-verified** — derived by reading current source/docs in this session.
- **committed-artifact** — a checked-in dated artifact; not proof of today's behavior (none used
  as proof here).
- **runtime-probed** — would require a fixed-seed dispatcher execution; not performed.
- **historical** — prior-report content; a lead only, never current status.

Every material claim in this report is **source-verified** unless explicitly labelled
otherwise. **Runtime behavior was not re-probed**; this audit can establish, from source, that a
path exists and is wired, and can prove arithmetic impossibilities, but cannot claim a
dispatcher path succeeded.

## Persona record

Seed `42` (fixed); ruleset `realism_v1`; opening `standard` (40-acre starting lease); horizon
365 days / 4 phases / 1,460 ticks; a mirrored 730-day horizon for rotation reasoning only.
This record applies to any arithmetic estimate in this report. No output is presented as
seed-1 or generic-reference profitability evidence.

## Symbol coverage against prompt §4

| Prompt-named symbol | Current source location | Status (source-verified) |
|---|---|---|
| `catalog/crops.ts#loadCropCatalog`, `findCropDefinition` | `catalog/crops.ts` (catalog `sunflower` row loaded) | present |
| `catalog/schemas.ts#CROP_IDS` | `schemas.ts:51` `sunflower` in closed union | present |
| `catalog/seed-populations.ts#seedPopulationForCrop` | `seed-populations.ts:229` → 22,000 planted / 19,800 final stand | present |
| `engine/varieties.ts#varietiesForCrop` | `varieties.ts:136-160` two sunflower varieties | present |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | `specialty-contracts.ts:843-871` `sunflower_oil` | present |
| `engine/phenology.ts#createCropStand`, `stageForGdd` | `phenology.ts:442`, `:534` | present |
| `engine/phenology.ts#stageForStandGdd`, `solarGddModifier`, `VERNALIZATION_REQUIRED_CHILLING_HOURS` | `phenology.ts:650`, `:1186`, `:201` | present (current authorities) |
| `engine/phenology.ts#advanceCropStandTick` | `phenology.ts:700` | present (live per-day authority; `advanceStandDayWithClimate` is test-only) |
| `engine/timing-curves.ts#PLANTING_SLOPES` | `timing-curves.ts:80` optimum day 140, 0.002/0.005, 8 °C gate | present |
| `timing-curves.ts#plantingDateYieldFactor`, `soilTemperatureGate`, `calibratedPlantingYieldFactor` | `timing-curves.ts:175,214,402` | present |
| `timing-curves.ts#FINAL_PLANTING_DAYS` (sunflower 165), `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR` 0.7 | `timing-curves.ts:965,1020,1033` | present |
| `timing-curves.ts#floweringHeatYieldFactor` | `timing-curves.ts:678` + `FLOWERING_HEAT_RULES.sunflower` (`:625`) | present |
| `timing-curves.ts#MULCH_BONUS_CROPS` contains sunflower | `timing-curves.ts:1146` | present |
| `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` 0.8 | `timing-curves.ts:1111` | present |
| `yield.ts#WATER_STRESS_KY`, `waterStressKyDiagnostics`, `etDeficitYieldFactor`, `nitrogenStressFactor`, `lodgingStressFactor` | `yield.ts:207` sunflower flowering 1.15; diagnostics live per prompt note | present |
| `engine/crop-nutrients.ts#applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` | `crop-nutrients.ts:189`, `:328` | present |
| `engine/nutrient-demand.ts#cumulativeBetaUptake`, `betaUptakePeak` | `nutrient-demand.ts:613`, `:679`; sunflower shape `:94` | present |
| `engine/crop-quality.ts#rotationPathogenPressure`, `specialtyCropEconomicsBand` | `crop-quality.ts:1722`, `:1852` | present |
| `crop-quality.ts#ROTATION_INTERVAL_YEARS` (sunflower 2), `ROTATION_PATHOGEN_HOST_GROUPS` (sclerotinia) | `crop-quality.ts:1685`, `:1664-1669` | present |
| `engine/harvest.ts#harvestToInventory`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome` | `harvest.ts:808,354,453,516` | present |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct` | `harvest-moisture.ts:30`, `:373` | present |
| `harvest.ts#drydownMoisture`, `moistureDiscountCents` | `harvest.ts:248`, `:299` | present |
| `crop-quality.ts#grainGradeAfterDrying`, `#oilseedLbPerBushel` (30 lb/bu), `grainTestWeightBand` | `crop-quality.ts:2812`, `:2609`, `:2754` | present |
| `engine/drying.ts#safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `mycotoxinRiskIndex`, `aerationEquilibriumMoisturePct`, `binEntryAllowed` | `drying.ts:409,460,1095,1330,1191,1863` | present |
| `engine/storage-logistics.ts#siloHeatingRisk`, `binMixingSpoilageShare`, `advanceWetHoldingClocks` | `storage-logistics.ts:1039,1217,796` | present |
| `engine/market-sale-paths.ts#settledLotPriceCents`, `lotQualityPricingInputs` | `market-sale-paths.ts:476`, `:185` | present |
| `engine/elevator.ts#buildSettlementTicket` | `elevator.ts:922` | present |
| `engine/observe.ts#buildObservation`, `observe-views.ts`, `observe-alerts.ts` | present; pollination block `observability.ts:804` | present |
| `engine/tick.ts#runTick` | `tick.ts:83` | present |
| `engine/ledger.ts#postLedgerEntry` | `ledger.ts:150` | present |
| `engine/scoring.ts#scoreFarmRun` (inventory/receivables NAV) | `scoring.ts:1291` + `NAV_BUCKET_BASES` | present |
| `engine/state/invariants.ts#assertStateInvariants` | `invariants.ts:127` (cash/ledger, lot holds, quantities) | present |
| `tools/registry.ts` `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`TOOL_REGISTRY` | `registry.ts:968,1157,1054,844` | present |

## Key source-derived verifications

1. **Pounds, not bushels.** `catalog sunflower.json` ceiling `2200 lb/ac`, price `25¢/lb`;
   `BUSHEL_WEIGHT_POUNDS` (core/units.ts:29) excludes sunflower; `oilseedLbPerBushel` returns
   30 lb/bu only for capacity/shrink/IP conversion; `markets.ts:1040` settles
   `paidQuantity(lb) × price(¢/lb)`. A 2,200 lb lot at 25¢/lb => 55,000¢/ac (**source-verified
   arithmetic**).
2. **Pollination live.** `agronomy.ts:1401-1412` → `phenology` daily quality →
   `crop-completion-harvest.ts#harvestPollinationValueFactor` (`:1323`, applied `:1377`); hive
   density from on-farm + rented colonies; weather through `forageWeatherFactor`.
3. **Sclerotinia live.** `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` shares sunflower /
   dry_bean; `rotationPathogenPressure` feeds `refinedRotationQualityFactor` → management
   quality in `agronomy.ts:2038`; `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`
   prices an unsprayed wet stand.
4. **Storage → price live.** `market-system.ts:602-737` shrinks oilseed lots nightly using
   oilseed silo-heating gate + bin prep + mixing spread, regrades, and the sale reads the
   persisted lot via `settledLotPriceCents`.
5. **Header scope.** `catalog/data/equipment.json:828` corn header `crop_scope` includes
   `sunflower`; `machinery.ts#headerCoversCrop` (`:984`) accepts it.

## What was NOT verified

- No dispatcher/runtime success: `availableToolsForState` → `invokeTool` success for a
  sunflower work order was read statically but not executed. **Not re-probed.**
- No fixed-seed economic result: costs/revenues reconciled structurally only; profitability
  unproven.
- No year-boundary replay executed; durability argued from persisted state + invariants only.
- The `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:1101`) is explicitly not wired into
  `events.ts`; only the Night notice/shrink path is live. The advisory-only status is disclosed
  here rather than treated as an implemented event.

## Deliverable locations

All files written only to `prompt_results/entity-readiness/crops/sunflower/`: README.md,
the 13 stage documents, findings-and-fixes.md, verification.md. Existing files in that folder
were overwritten. `stages.md` retains a short pointer to the per-stage documents.
