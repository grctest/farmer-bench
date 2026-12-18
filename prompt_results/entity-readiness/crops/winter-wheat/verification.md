# Verification — `winter_wheat` entity audit

## What was read (`source-verified`)

**Design docs (all non-test Markdown directly under `lat.md/`, plus root docs):** `README.md`, `CHANGELOG.md`, and the focus docs `lat.md/crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` (plus the directory inventory of all `lat.md/*.md` files). `plans/` and `deferred/` were not used to establish current status.

**Full prompt:** `prompts/plan-prompt/crops-04-winter-wheat.md` read in full and executed.

**Source anchors read directly:**
- Catalog/identity: `catalog/data/crops/winter_wheat.json`, `catalog/data/crops/README.md`, `catalog/data/products/seed.json`, `catalog/data/grain-handling.json`, `catalog/crops.ts#cropCalendarWindow`, `catalog/seed-populations.ts#seedPopulationForCrop`, `catalog/schemas.ts#CROP_IDS`, `catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE`, `catalog/seed-populations.ts`.
- Horizon/cross-year: `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`, `requiredHarvestHorizonDays`; `tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`, `createHarvestWorkOrder`; `tools/registry-work-order-planting.ts` (disclosure at `:1727-1763`); `tools/registry/observability.ts` (`:1036-1091`, `:1887-1948`); `tools/tool-codes.ts#HARVEST_OUTSIDE_HORIZON`.
- Phenology/vernalization: `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `stageForStandGdd`, `advanceCropStandTick`, `vernalizationProgress`, `vernalizationSatisfied`, `predictedFloweringDayFor`, `effectiveGddForDay`, `solarGddModifier`; `engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS`, `chillingHoursSincePlanting`, `waterStressKyDiagnostics`, per-tick stand advance (`:1996-2010`).
- Yield/stress/nutrition: `engine/yield.ts#WATER_STRESS_KY`, `waterStressStageFor`, `kyForCropStage`, `etDeficitYieldFactor`, `nitrogenStressFactor`; `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `ROTATION_INTERVAL_YEARS`, `fusariumTimingAdjustment`, `grainGradeAfterStorageDays`, `advanceStoredCropQuality`; `engine/nutrient-timing.ts`, `engine/nutrient-demand.ts`.
- Harvest/grading: `engine/harvest.ts#sproutDamagePctForHarvest`, `SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT`, `harvestToInventory`; `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`; `engine/crop-completion-harvest.ts` (Fusarium/sprout/settlement at `:1090-1459`, `:1620-1666`), `#completedHarvestSprays`, `#fungicideSprayedAtHead`.
- Storage/spoilage: `engine/drying.ts#safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `effectiveGradeForLot`, `grainNightShrinkLoss`, `binEntryAllowed`; `engine/storage-logistics.ts#advanceWetHoldingClocks`, `siloHeatingRisk`, `binMixingSpoilageShare`, `binSpoilageLossBu`, `BIN_PREP_MULTIPLIER_*`; `engine/market-system.ts#createMarketSystem` Night wiring.
- Sale/ledger/scoring: `engine/market-sale-paths.ts#settledLotPriceCents`, `lotQualityPricingInputs`, `saleRefusalFor`, `CONTRACT_FALLBACK_FACTOR`; `engine/elevator.ts#buildSettlementTicket`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`; `engine/timing-curves.ts#contractSettlementMode`, `#MULCH_BONUS_CROPS`, `#PLANTING_SLOPES`, `#FINAL_PLANTING_DAYS`; `engine/state/invariants.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts` callers located via search.
- Prior report in the target folder was read **after** forming current findings and used only as a `historical` lead.

## Configuration recorded

| Parameter | Value | Source of the value |
|---|---|---|
| Seed | No seed-specific runtime evidence used | no dispatcher probe authorized |
| Ruleset | `realism_v1` / canonical single mode | `engine/run-config.ts#SPATIAL_DEFAULTS` |
| Opening scenario | Canonical opening strip zones, 40-acre starting lease | `engine/scenario.ts`, `lat.md/crops.md` |
| Scored horizon | 365 days | `README.md`, `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts` |
| Winter-wheat requirement | 730 days | `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` |

## Explicitly not done

- No `bun test`, `npm test`, check chain, CI, or test harness of any kind (operator prohibition).
- No fixed-seed public-dispatcher probe (no explicit operator authorization); **runtime behavior was not re-probed**. No claim of runtime success is made.
- No live model provider / LLM API call.
- No modification of source, tests, catalogs, config or `lat.md/` — only report Markdown in `prompt_results/entity-readiness/crops/winter-wheat/` was written.

## Evidence-class legend applied

- `source-verified` — claim derived from current source files read in this session (all findings WW-01…WW-05 and all stage verdicts).
- `historical` — prior report / committed artifacts used only to locate leads; never to establish current status.
- `runtime-probed` — none.
- `committed-artifact` — none relied on for status.

## Result

**Overall: Partially functional.** Technical support is complete through autumn establishment, vernalization gating, monitoring, grading, storage and sale settlement, but the cross-year harvest is unreachable in the default 365-day horizon (WW-01, source-derived impossibility), and the Feekes spray gate is mis-anchored to the planting year (WW-02). Economic viability is **not demonstrated** — in the scored horizon the entity can only incur costs. The only correction for WW-01 that the current source discloses (`season --days 730`) is a CLI flag outside the agent's public tool surface. No runtime probe was performed.
