# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

Audit context for every check below: seed `--seed 1` (recorded; **not probed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence class: `source-verified` only. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run (no operator authorization).

## Source symbol anchors (prompt §4 + current implementation notes)

Every anchor was checked for file presence, symbol presence, export status and identifier occurrences across `src/`. Counts are `rg -o` matches over `src/`.

| Anchor | File | Symbol | Exported | Occurrences |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 24 |
| `engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 13 |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 |
| `engine/transplants.ts#TRANSPLANT_CROPS` | yes | yes | yes | 7 |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 12 |
| `engine/phenology.ts#createCropStand` | yes | yes | yes | 11 |
| `engine/phenology.ts#stageForGdd` | yes | yes | yes | 16 |
| `engine/phenology.ts#FLOWERING_GDD_FRACTION` | yes | yes | yes | 2 |
| `engine/crop-zones.ts#floweringHeatGroup` | yes | yes | yes | 8 |
| `engine/yield.ts#yieldPotential` | yes | yes | yes | 10 |
| `engine/yield.ts#harvestedYield` | yes | yes | yes | 8 |
| `engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 6 |
| `engine/postharvest.ts#buildPostharvestLine` | yes | yes | yes | 4 |
| `engine/postharvest.ts#processHarvestLot` | yes | yes | yes | 9 |
| `engine/postharvest.ts#advancePostharvestNight` | yes | yes | yes | 3 |
| `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | yes | yes | yes | 6 |
| `engine/value-added-processing.ts#gradedLotSaleGate` | yes | yes | yes | 14 |
| `engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | 19 |
| `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 3 |
| `tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `engine/direct-channels.ts#directCapacityRemaining` | yes | yes | yes | 13 |
| `engine/direct-channels.ts#directSalePriceCents` | yes | yes | yes | 8 |
| `engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | yes | 21 |
| `engine/food-safety.ts#traceabilityComplete` | yes | yes | yes | 19 |
| `tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | 5 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `engine/observe-alerts.ts#domainObservationAlerts` | yes | yes | yes | 3 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `engine/state/nav.ts#detailedNavSync` | yes | yes | yes | **1 (declaration only) → FF-11** |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | yes | 3 |
| `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | 5 |
| `engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 |

All 46 prompt anchors resolve. 45 of 46 have live callers; `detailedNavSync` has only its declaration.

## Additional symbols cited in this report

| Symbol | File | Verified |
|---|---|---|
| `FLOWER_COOLER_BUILD_SPEC` | `engine/infrastructure-assets.ts` | yes |
| `flowerCoolingGate`, `flowerLotCoolingGate`, `flowerCoolerCapacityGate` | `engine/infrastructure-assets.ts` | yes |
| `flowerCoolerStructures`, `flowerCoolerLoadBunches`, `flowerCoolerSpoilageFactor` | `engine/infrastructure-assets.ts` | yes |
| `holdFlowers` | `tools/registry/storage.ts` | yes |
| `flowerCutCycleForYear` | `engine/phenology.ts` | yes |
| `flowerStandHarvestReady` | `engine/phenology.ts` | yes |
| `flowerHarvestReady`, `flowerCutWindowAllows`, `createFlowerCuttingState` | `engine/flower-contract.ts` | yes |
| `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality`, `persistedFlowerSaleGrade` | `engine/flower-quality.ts` | yes |
| `settleFloristDemand`, `flowerDemandHeadroom`, `disposeFlowerLot`, `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight` | `engine/flower-enterprise.ts` | yes |
| `applyFlowerHarvestCompletion` | `engine/crop-completion.ts` | yes |
| `harvestZone`, `withStandTelemetry` | `engine/crop-zones.ts` | yes |
| `evaluateCropKillGates` | `engine/crop-kill-gates.ts` | yes |
| `FLOWERING_HEAT_RULES` | `engine/timing-curves.ts` | yes |
| `get_crop_guide`, `get_market_channels` | `tools/registry/observability.ts`, `tools/registry/quotes.ts` | yes |
| `holdFlowers` reachable via `manage_storage` action list | `tools/registry/storage.ts` line ~2299 | yes |
| `PROFIT_OPPORTUNITIES` (no flower lever) | `engine/profit-opportunities.ts` | yes |

## `lat.md` references read

`lat.md/lat.md`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. No `plans/` or `deferred/` content was read.

## Resolved items re-checked (not re-reported)

| Item | Current check | Result |
|---|---|---|
| AUD-01 — flower enterprise end-to-end | `flower-contract.ts`, `flower-enterprise.ts`, `applyFlowerHarvestCompletion`, `florist_direct`/`flower_cull` present and wired | resolved |
| AUD-02 heat half | `floweringHeatGroup` routes `cut_flowers`/`sunflower_flowers`; `FLOWERING_HEAT_RULES` has both | resolved |
| FF-03 cull outlet | `flower_cull` channel + `disposeFlowerLot` reachable | resolved |
| FF-04 cooler gate | `flowerCoolingGate` / `flowerLotCoolingGate` gate holding and sale | resolved (capacity is a new gap: FF-06) |
| AUD-03 buyer standing | `buyerStandingBlock` called in `sell_direct` | resolved |
| HI-04 transplant crops | `TRANSPLANT_CROPS.cut_flowers` present | resolved |
| FF-05 flower NAV line | zero flower references in `scoring.ts`; flower value rides shared buckets | **still open** |

## Arithmetic checks (source-derived, not runtime)

| Check | Inputs | Result |
|---|---|---|
| Opening field zones | `buildOpeningStripZonesForField(F-001, 40 ac)` → 2 × 20 ac | confirmed |
| Per-cut flower yield potential | `yield_ceiling 12,000 / expected_cuts 4 = 3,000 bunch/ac` | confirmed (`crop-completion.ts` line 1116) |
| One-zone cut quantity | 3,000 × 20 ac × ~0.5–0.9 quality = 30,000–59,000 bunches | exceeds 2,400-bunch cooler → FF-06 |
| Re-bloom GDD | `650 × 0.5 = 325 GDD`; at 12 GDD/day ≈ 27 days | fits the 20-day cut windows if cut early |
| Grading bench throughput | 300 kg/day / 0.8 lb bunch ≈ 826 bunches/day | cannot drain a zone cut before vase life ends |

## What was not verified

- Runtime dispatcher behaviour for any stage (no fixed-seed probe).
- Any `bun test`/unit/regression suite result, and no full check chain.
- Profitability on seed 1, or any fixed-seed 365-day terminal state.
- Whether a test exists for each new finding (only source-level fix + regression scenarios are proposed).


---

## Remediation verification (2026-12-31)

Targeted checks only, run from the repo root:

| Command | Result |
|---|---|
| `bun test tests/unit/v6-flower-farmer.test.ts` | **11 pass / 0 fail** (38 expects) — FF-05, FF-06, FF-07, FF-08, FF-09, FF-10, FF-11 regression coverage |
| `bun test tests/flower-cooler.test.ts` | **10 pass / 1 fail** — the single failure is `a refused flower lot is disposed without a cooler` (cull lot sold for 2 of 10 bunches remains partly in inventory); `market-channels.ts` was modified at 04:50 by a separate task and is outside FF-05..FF-11. The FF-05 stale `FC3-NAV-DOUBLE-COUNT` expectation was updated and now passes |
| `bunx biome check tests/unit/v6-flower-farmer.test.ts tests/flower-cooler.test.ts src/farmbench/engine/crop-quality.ts src/farmbench/engine/scoring.ts src/farmbench/tools/registry/storage.ts src/farmbench/engine/infrastructure-assets.ts src/farmbench/tools/registry/structures.ts src/farmbench/engine/crop-completion.ts src/farmbench/engine/crop-zones.ts src/farmbench/engine/agronomy.ts src/farmbench/engine/observe-alerts.ts src/farmbench/engine/profit-opportunities.ts src/farmbench/tools/registry/observability.ts src/farmbench/engine/state/nav.ts src/farmbench/runner/results.ts` | **0 errors**, 37 pre-existing lint warnings |

### New regression tests (`tests/unit/v6-flower-farmer.test.ts`)

1. `hold_flowers cools a partial quantity and leaves the rest as raw stock` (FF-06)
2. `a cooler-full refusal names a tool that can free capacity` (FF-06/FF-09)
3. `build_structure allows a second flower cooler with a unique id` (FF-06)
4. `a cool flowering night clears the persisted hot-day counter` (FF-07)
5. `a non-final flower cut resets the hot-day counter for the next bloom` (FF-07)
6. `hot flowering days downgrade the flower harvest grade` (FF-08)
7. `a full cooler alert names sell_direct` (FF-09)
8. `get_crop_guide publishes the flowering ladder, cut windows and cuts` (FF-10)
9. `get_profit_levers exposes the flower lever` (FF-10)
10. `flower NAV line is carved out without changing the total` (FF-05)
11. `get_nav_breakdown uses the detailedNavSync readout path` (FF-11)

### Runtime claims
- Still no fixed-seed 365-day dispatcher probe was run; all evidence remains unit/source-verified.
