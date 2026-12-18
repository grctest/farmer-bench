# Verification — barley

## Configuration recorded

| Field | Value |
|---|---|
| Seed | `3` (fixed; declared, not executed) |
| Ruleset | `standard` (`createStandardSystems`) |
| Opening scenario | canonical `standard` opening |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Persona | single spring-barley crop: catalog → soil → N → weather → practices → planting → growth → harvest → grading → sale → storage → fallback → profit |
| Dispatcher probe | **skipped** — no explicit operator authorization; runtime behavior not re-probed |

## What was read (source-first)

- The prompt `prompts/plan-prompt/crops-11-barley.md` in full.
- All non-test Markdown directly under `lat.md/`, plus root `README.md` and
  `CHANGELOG.md`. Focus docs: `crops.md`, `crop-operations.md`, `land-water.md`,
  `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`. `plans/` and `deferred/`
  were **not** used to establish current status; one plan line was read only to
  surface the documented spec discrepancy (BAR-L1).
- Prior folder `prompt_results/entity-readiness/crops/barley/` was read only as
  a historical lead; every finding was re-derived from current source.
- Source symbols verified (non-exhaustive):
  `catalog/data/crops/barley.json`, `catalog/data/grain-handling.json`,
  `catalog/schemas.ts`, `catalog/crops.ts#findCropDefinition`,
  `catalog/seed-populations.ts#seedPopulationForCrop`, `core/units.ts`,
  `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`,
  `#maltingContractClaimStatus`, `#maltingBarleySettlementCents`,
  `engine/timing-curves.ts#PLANTING_SLOPES`, `#CALIBRATED_PLANTING_WINDOWS`,
  `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`,
  `#FINAL_PLANTING_VOID_FACTOR`, `#CONTRACT_FALLBACK_FACTOR`,
  `#contractSettlementMode`, `#MULCH_BONUS_CROPS`, `#FLOWERING_HEAT_RULES`,
  `engine/crop-quality.ts#maltingBarleyQuality`, `#MALTING_PROTEIN_BAND_PCT`,
  `#MALTING_DON_REJECT_RISK_PCT`, `#rotationPathogenPressure`,
  `#ROTATION_PATHOGEN_HOST_GROUPS`, `#refinedRotationQualityFactor`,
  `#cropQualityRefusal`, `#advanceStoredCropQuality`,
  `#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`,
  `#publishedTestWeightBandForCrop`, `engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`,
  `#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`,
  `engine/crop-completion.ts:985–1058`, `engine/crop-completion-harvest.ts:955–1007, 1407–1464`,
  `engine/market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`,
  `#GRADE_DISCOUNTS`, `#refusedSaleDisposal`, `#barleyMoistureDockCentsPerBu`,
  `engine/drying.ts#safeStorageMoisture`, `#estimateDrying`, `#planDryerBatch`,
  `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#dryGrainLot`,
  `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`,
  `engine/storage-logistics.ts#siloHeatingRisk`, `#binMixingSpoilageShare`,
  `#advanceWetHoldingClocks`, `#storageCapacityAvailable`,
  `engine/market-system.ts:528–689`, `engine/pests.ts#CROP_SPRAY_WINDOWS.barley`,
  `#diseaseInfectionPressure`, `engine/phenology.ts#advanceCropStandTick`,
  `#stageForStandGdd`, `#predictedFloweringDayFor`,
  `tools/registry/observability.ts:700–764, 1760–1809`,
  `tools/registry/logistics.ts:1745–1864`, `tools/registry/markets-specialty.ts:1440–1548`,
  `engine/market-sale-paths.ts` call sites, `engine/tick.ts#runTick`,
  `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`,
  `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`.

## Explicitly not done

- No `bun test`, check chain, CI or any test command (operator prohibition).
- No live model provider / LLM API.
- No fixed-seed dispatcher probe; no runtime cash/NAV observation; state
  transitions were read statically only. Committed artifacts and prior reports
  are dated evidence, not proof that today's source behaves identically.
- No source, test, catalog, config or `lat.md/` file was modified. Only the
  seven README/stage/finding documents in this folder were written.

## How claims are labelled

- **source-verified** — derived from a current source file/symbol read (all
  stage traces).
- **committed-artifact** — catalog JSON values (`barley.json`,
  `grain-handling.json`) and the published source register.
- **historical** — a prior-folder lead, used only to choose a probe and then
  re-derived; if current source disagrees, the source wins.
- **runtime-probed** — none in this audit.

## Result

- Overall **Partially functional**.
- Technical support **Partially functional** (3 High, 2 Medium, 2 Low findings;
  core loop source-live but malting gate parity and drying ceiling defective).
- Economic viability **Not verifiable** (no fixed-seed barley run or probe).
- Top findings: BAR-H1 (elevator malting-premium gate bypass), BAR-H2
  (unenforced 43 °C malting drying ceiling), BAR-H3 (harvest-moisture-fixed
  malting grade with no post-drying recheck).
