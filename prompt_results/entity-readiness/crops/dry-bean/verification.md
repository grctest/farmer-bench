# Verification method and anchor resolution

Audit run: 2026-12-29. Scope: `prompts/plan-prompt/crops-10-dry-bean.md`.
Method: source-first read of current `src/` and `lat.md/`; no test runner, no live model
provider and no fixed-seed dispatcher probe were executed.

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | Every claim in every stage doc and finding |
| `committed-artifact` | Test files cited only as supporting references (e.g. `tests/unit/engine/phenology.test.ts`) |
| `runtime-probed` | **none** |
| `historical` | Prior report items superseded or confirmed |

## Prompt-named anchors — resolution

Each prompt-named `file#symbol` was resolved in the current tree.

| Anchor | Result |
|---|---|
| `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | resolved |
| `catalog/schemas.ts#CROP_IDS` | resolved (contains `dry_bean`) |
| `catalog/seed-populations.ts#seedPopulationForCrop` | resolved (3,500 seeds/lb; band 60k–180k) |
| `timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS` | resolved |
| `phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#effectiveGddForDay`, `#photoperiodFactor`, `#predictedFloweringDayFor` | resolved; `advanceStandDayWithClimate` is test-only, live path `#advanceCropStandTick` |
| `yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor` | resolved (`waterStressFactor` advisory only) |
| `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` | resolved |
| `nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | resolved |
| `crop-quality.ts#rotationPathogenPressure` | resolved (live in `refinedRotationQualityFactor` + observability) |
| `harvest.ts#harvestToInventory`, `#moistureDiscountCents`, `#drydownMoisture` | resolved (`moistureDiscountCents` preview-only) |
| `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct` | resolved |
| `drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#planDryerBatch`, `#aerationEquilibriumMoisturePct`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` | resolved |
| `crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays` | resolved (but gated on `storability`/`bu`) |
| `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#storageCapacityAvailable` | resolved |
| `market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS` | resolved |
| `elevator.ts#buildSettlementTicket` | resolved |
| `registry.ts#exportToolSchemas`, `#availableToolsForState`, `#TOOL_REGISTRY` | resolved |
| `tick.ts#runTick`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | resolved |
| `weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS`, `#dailyWeather`, `#weatherYearFor` | resolved (`weatherYearFor` zero-caller, F-05) |
| `agronomy.ts#waterStressKyDiagnostics`, `#etWaterQualityCounterfactual` | resolved (live) |

## `lat.md` references read

- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`,
  `lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/scheduler.md`,
  `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
  `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus root `README.md` and `CHANGELOG.md`.
- No `plans/` or `deferred/` material was consulted for current status.

## Commands used (read-only)

`rg` searches over `src/` and `lat.md/`; `python3` inspection of the JSON catalog
(`markets.json`) and `sed` reads of source slices. No files under `src/`, `tests/`,
`catalogs`, `config` or `lat.md/` were modified.

## Limits

- This is a source-derived audit. It can establish defects and impossibilities but must
  not claim runtime success.
- No fixed seed, ruleset, opening scenario or horizon was executed; economic viability is
  reported only as "not verifiable".
- The catalog 2,000 lb/ac × 35 ¢/lb figure is a stale illustration, not realised revenue.

---

## Post-implementation verification (2027-01-01)

The audit's source claims were re-checked against the working tree and the implemented
fixes were exercised with the entity-readiness regression suite.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-dry-bean.test.ts` | **pass** — 31 pass, 0 fail, 126 expect() calls (DB-01..DB-19) |
| `bun test tests/unit/engine/storage-move-unit.test.ts tests/unit/engine/p0-grain-quality-integrity.test.ts` | **pass** — 15 pass, 0 fail (shared storage/grain pathways) |
| `bunx biome check tests/unit/entity-readiness/crops-dry-bean.test.ts` | **pass** — 1 pre-existing shadowed-variable warning (DB-17), no errors |
| `rg -n "weatherYearFor" src/ tests/ lat.md/` | **empty** — the zero-caller export is gone (F-05) |
| `rg -n "isGrainWeightLot|grainWeightLbPerBushel" src/` | resolves in crop-quality, market-system, drying, elevator, storage, observe-views, invariants |

### Evidence map (findings → tests)

| Finding | Regression tests |
|---|---|
| F-01 | DB-01, DB-14 |
| F-02 | DB-15 |
| F-03 | DB-16 |
| F-04 | DB-17 |
| F-05 | DB-19 |
| F-06 | DB-18 |

### New evidence class

`runtime-probed` is now available for the finding-level unit/integration paths above
(direct engine/helper calls and tool invocations via `findTool(...).invoke`). No fixed-seed
365-day dispatcher probe was executed, so the economic result claim remains unprobed.
