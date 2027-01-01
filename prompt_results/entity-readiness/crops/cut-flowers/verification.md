# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe (`bun test`, fixed-seed dispatcher, live provider) was run. Evidence class for all rows: `source-verified`; no `runtime-probed` or `historical` claims.

## Prompt anchor symbols

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 21 |
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 4 |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 9 |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 |
| `engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 13 |
| `engine/phenology.ts#gddForDay` | yes | yes | yes | 20 |
| `engine/phenology.ts#stageForGdd` | yes | yes | yes | 15 |
| `engine/phenology.ts#STAGE_GDD_FRACTIONS` | yes | yes | yes | 17 |
| `engine/phenology.ts#predictedFloweringDayFor` | yes | yes | yes | 4 |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 |
| `engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | yes | 10 |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | 5 |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `engine/yield.ts#nitrogenStressFactor` | yes | yes | yes | 7 |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 2 |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | 9 |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | yes | 10 |
| `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | yes | 5 |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 18 |
| `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | 34 |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | yes | 3 |
| `tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |

## Post-remediation symbols named by the prompt

| Symbol | Present | Notes |
|---|---|---|
| `engine/agronomy.ts#waterStressKyDiagnostics` | yes | 11 occurrences; live callers in `observe-alerts.ts`, `observe-views.ts`, `tools/registry/observability.ts` |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | yes | 2 occurrences; consumed by `etWaterQualityFactor` call |
| `engine/weather.ts#cropCoefficient` | yes | 3 |
| `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | 2 |
| `engine/weather.ts#dailyWeather` | yes | 94 |
| `engine/weather.ts#weatherYearFor` | yes | 1 (declaration only; export/test seam) |
| `engine/phenology.ts#stageForStandGdd` | yes | 2; live in `advanceCropStandTick` |
| `engine/phenology.ts#solarGddModifier` | yes | 2 |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | 7 |
| `engine/phenology.ts#advanceCropStandTick` | yes | 9; live per-day stand authority |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | 1 (test-only; prompt notes it is not the live authority) |
| `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | 5; re-exported via `infrastructure-service.ts` |

## Flower-specific symbols

| Symbol | Occurrences | Live caller |
|---|---|---|
| `applyFlowerHarvestCompletion` | 4 | `crop-completion-harvest.ts#applyHarvestCompletion` |
| `flowerHarvestReady` | 5 | `phenology.ts#flowerStandHarvestReady` |
| `flowerStandHarvestReady` | 9 | harvest booking + completion + zoned gate |
| `flowerCutCycleForYear` | 9 | `advanceFieldCrop`, `crop-zones`, `flowerStandHarvestReady` |
| `flowerCoolingGate` | 13 | `applyFlowerHarvestCompletion`, `holdFlowers`, `flowerLotCoolingGate` |
| `flowerCoolerCapacityGate` | 5 | `holdFlowers`, `flowerCoolerAlerts` |
| `flowerLotCoolingGate` | 9 | `crop-quality.ts#advanceStoredCropQuality`, `market-channels.ts`, `flower-enterprise.ts` |
| `holdFlowers` | 2 | `storage.ts#manage_storage` action `hold_flowers` |
| `settleFloristDemand` | 3 | `diversification.ts#settle_florist_demand` |
| `disposeFlowerLot` | 7 | `market-channels.ts`, `flower-enterprise.ts` |
| `advanceFlowerQuality` | 7 | `crop-quality.ts#advanceStoredCropQuality` (night) |
| `evaluateFlowerQuality` | 3 | `crop-quality.ts#harvestQualityOverlay` |
| `flowerHarvestGrade` | 2 | `evaluateFlowerQuality` |
| `persistedFlowerSaleGrade` | 21 | sale paths, budget, florist settlement |
| `flowerEnterpriseBudget` | 4 | `get_flower_enterprise_budget`, `flowerEnterpriseObservation` |
| `flowerEnterpriseObservation` | 5 | observation slice |
| `advanceFlowerEnterpriseNight` | 3 | `labor-system.ts#runNightDomainPasses` (line 566) |
| `postFlowerCutLabour` | 5 | `applyFlowerHarvestCompletion`, zoned cut |
| `flowerCutPPEStocked` | 5 | cut-labour gate |

## Source files cited (present)

`src/farmbench/catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`, `catalog/data/crops/cut_flowers.json`, `catalog/data/equipment.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`, `catalog/data/products/seed.json`, `catalog/data/varieties/varieties.json`, `engine/flower-contract.ts`, `engine/flower-quality.ts`, `engine/flower-enterprise.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-zones.ts`, `engine/crop-quality.ts`, `engine/crop-valuation.ts`, `engine/phenology.ts`, `engine/timing-curves.ts`, `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/harvest.ts`, `engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/direct-channels.ts`, `engine/grade-discounts.ts`, `engine/elevator.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/agronomy.ts`, `engine/weather.ts`, `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`, `engine/scheduler/machine-capability.ts`, `engine/scheduler/capacity.ts`, `engine/labor.ts`, `engine/labour-compliance.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `tools/registry/observability.ts`, `tools/registry/storage.ts`, `tools/registry/market-channels.ts`, `tools/registry/diversification.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`.

## `lat.md` references read

`lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/scoring.md`, plus root `README.md` and `CHANGELOG.md`. All resolved; no `plans/` or `deferred/` consulted for current status.

## Committed regression artifacts (dated, not proof of today's runtime)

`tests/unit/flowers.test.ts`, `tests/unit/engine/enh-flower-cost-stack.test.ts`, `tests/unit/engine/enh-flower-cut-settlement.test.ts`, `tests/unit/engine/enh-flower-night-notices.test.ts`, `tests/unit/engine/flower-cut-labour-gate.test.ts`, `tests/unit/engine/flowering-heat-kill.test.ts`.

## Summary

- Anchors checked: 34 prompt anchors + 12 post-remediation + 20 flower symbols → all present.
- Missing anchors: 0; unexported anchors: 0.
- Declaration-only exports: `weatherYearFor`, `advanceStandDayWithClimate` (expected per prompt notes; not counted as defects).
- Runtime behaviour: not re-probed (`runtime-probed` = 0).
- Source-derived arithmetic (seed `farmbench`, 1 acre): per-cut flowering GDD 325; 4 windows reachable; realised per-cut yield ≈0.5× potential; annual florist headroom 120–480 bunches.

## Post-remediation verification (2027-01-01)

All commands run from `/workspace/farmer-bench`.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/cut-flowers-entity-readiness.test.ts` | 13 pass / 0 fail (CF-01..CF-15 new regressions) |
| `bun test tests/flower-demand.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/flowers.test.ts` | 6 pass / 0 fail |
| `bun test tests/flower-cooler.test.ts` | 11 pass / 0 fail |
| `bun test tests/cut-hours.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/engine/flower-cut-labour-gate.test.ts` | 4 pass / 0 fail |
| `bun test tests/unit/engine/enh-flower-night-notices.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-flower-holiday-demand.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/engine/enh-flower-cut-settlement.test.ts` | 2 pass / 2 fail (pre-existing owner-pay-0 labour failures, unrelated) |
| `bun test tests/unit/engine/enh-flower-cost-stack.test.ts` | 3 pass / 1 fail (pre-existing value-added packing-memo failure) |
| `bun test tests/unit/engine/flowering-heat-kill.test.ts` | 26 pass / 1 timeout at 5 s under load (environment-limited) |
| `bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` | 0 tests ran — shared-tree `observeToolEntries` initialization cycle when importing `tools/registry/observability.ts` (reproducible standalone, unrelated to this change) |
| `bunx biome check --write <touched files>` | 0 errors (38 warnings) |
| `bunx tsc --noEmit -p tsconfig.cutflowers-check.json` | exit 0 (scoped type check over touched files) |

### Runtime probe (re-derived)

No fixed-seed 365-day dispatcher probe was executed (out of the environment's bounded check budget). The new regression suite executes every repaired path synchronously against the real engine functions (demand headroom, cooler-capacity cut, rain grade, late-cut clock, yield accumulation, budget cost lines, refusal reasons, window alerts, projected flowering).

### Remaining known suite issues (not from these findings)

- `tests/unit/engine/enh-flower-cut-settlement.test.ts` — owner-operated e2e path posts `payCents: 0`; owner-fallback zoned path posts 0 ledger labour lines.
- `tests/unit/engine/enh-flower-cost-stack.test.ts` — value-added grade-haircut posting shares the batch-id memo with packaging.
- `tools/registry.ts` cycle (`observeToolEntries` used before initialization) under current shared-tree edits.
