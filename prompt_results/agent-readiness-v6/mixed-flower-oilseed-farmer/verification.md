# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Seed not run (no runtime probe); ruleset `standard`; opening `F-001` (two zones) + `H-001`; horizon 365 days.

## Evidence classes

- `source-verified`: every table row below was read in the current tree.
- `committed-artifact`: none used to establish current status.
- `runtime-probed`: none.
- `historical`: prior audit/implementation notes used only as leads.

## Source symbol anchors

Occurrences were counted across `src/` with fixed-string search; `self` counts lines in the owning file.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 50 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 65 |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 17 |
| `src/farmbench/engine/varieties.ts#rankVarieties` | yes | yes | yes | 7 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-plan.ts#recordCropPlan` | yes | yes | yes | 3 |
| `src/farmbench/engine/field-history.ts#withFieldHistory` | yes | yes | yes | 14 |
| `src/farmbench/engine/field-history.ts#rotationAcceptance` | yes | yes | yes | 13 |
| `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/field-history.ts#rotationDiversityIndex` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | yes | 3 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 6 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | yes | 2 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 12 |
| `src/farmbench/engine/worker-performance.ts#performanceScore` | yes | yes | yes | 19 |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | 19 |
| `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | yes | yes | yes | 20 |
| `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/yield.ts#harvestedYield` | yes | yes | yes | 50 |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` | yes | yes | yes | 5 |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | yes | 21 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/nav.ts#detailedNavSync` | yes | yes | yes | 1 (no `src/` caller; tests only) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | 5 |

## Additional symbols inspected for findings

| Symbol | Owner | Occurrences | Evidence |
|---|---|---|---|
| `FLOWER_CROP_IDS` | `src/farmbench/catalog/schemas.ts` | 9 | source-verified |
| `isFlowerCropId` | `src/farmbench/engine/flower-contract.ts` | 31 | source-verified |
| `FLOWERING_HEAT_RULES` | `src/farmbench/engine/timing-curves.ts` | 14 | source-verified |
| `floweringHeatGroup` | `src/farmbench/engine/crop-zones.ts` | 6 | source-verified |
| `flowerHarvestGrade` | `src/farmbench/engine/flower-quality.ts` | 2 | source-verified (caller omits `floweringHotDays`) |
| `evaluateFlowerQuality` | `src/farmbench/engine/flower-quality.ts` | 2 | source-verified |
| `applyFlowerHarvestCompletion` | `src/farmbench/engine/crop-completion.ts` | 3 | source-verified |
| `harvestZone` | `src/farmbench/engine/crop-zones.ts` | 6 | source-verified |
| `flowerLotMassPathRefusal` | `src/farmbench/engine/flower-enterprise.ts` | 0 callers | source-verified — MXF-05 |
| `flowerCoolerCapacityGate` | `src/farmbench/engine/infrastructure-assets.ts` | 4 | source-verified — MXF-06 |
| `flowerCoolerAlerts` | `src/farmbench/engine/observe-alerts.ts` | 2 | source-verified |
| `get_market_offers` | `src/farmbench/tools/registry/observe.ts` | 1 | source-verified — MXF-04 |
| `buildFlowerCoolerStructure` | `src/farmbench/engine/infrastructure-assets.ts` | 2 | source-verified |
| `flowerEnterpriseBudget` | `src/farmbench/engine/flower-enterprise.ts` | 2 | source-verified |
| `flowerEnterpriseObservation` | `src/farmbench/engine/flower-enterprise.ts` | 2 | source-verified |

## Source files cited

- `src/farmbench/catalog/schemas.ts` — present
- `src/farmbench/catalog/seed-populations.ts` — present
- `src/farmbench/catalog/data/varieties/varieties.json` — present
- `src/farmbench/catalog/data/markets/markets.json` — present
- `src/farmbench/catalog/data/crops/cut_flowers.json` — present
- `src/farmbench/catalog/data/crops/sunflower_flowers.json` — present
- `src/farmbench/catalog/data/crops/sunflower.json` — present
- `src/farmbench/engine/buyer-standing.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-plan.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/field-history.ts` — present
- `src/farmbench/engine/flower-contract.ts` — present
- `src/farmbench/engine/flower-enterprise.ts` — present
- `src/farmbench/engine/flower-quality.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/specialty-contracts.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/nav.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/timing-curves.ts` — present
- `src/farmbench/engine/value-added-processing.ts` — present
- `src/farmbench/engine/varieties.ts` — present
- `src/farmbench/engine/worker-performance.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets-specialty.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/active-domains.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/validity.md` | yes |

## Summary

- Prompt anchors checked: 44; missing: 0.
- Symbols with no `src/` caller: 2 (`detailedNavSync`, `flowerLotMassPathRefusal`).
- `lat.md` references unresolved: 0.
- Runtime probes: 0 (no fixed-seed dispatcher run performed).
- Evidence: all findings and stage rows are `source-verified`.


## Remediation verification (2026-12-31)

Re-verified against the current `src/` tree; all open findings were fixed or confirmed already fixed.

- `rg -n "flowerLotMassPathRefusal" src/` now returns live callers in `src/farmbench/engine/drying.ts` (in addition to the declaration).
- `rg -n "detailedNavSync" src/` now returns the production caller in `src/farmbench/tools/registry/observability.ts`.
- `rg -n "floweringHotDays" src/farmbench/engine/crop-quality.ts` returns the `evaluateFlowerQuality` argument.
- `flower` bucket exists in `src/farmbench/engine/scoring.ts#computeNav`/`computeDetailedNav`.

### Commands run (timeout 180 on every command)

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` | 11 pass, 0 fail (35 expects) |
| `bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` | 15 pass, 0 fail (35 expects) |
| `bun test tests/unit/v6-flower-farmer.test.ts` | 11 pass, 0 fail (38 expects) |
| `bun test tests/unit/flowers.test.ts` | 6 pass, 0 fail (58 expects) |
| `bun test tests/unit/engine/crop-care-expansion.test.ts` | 9 pass, 0 fail (30 expects) |
| `bunx biome check <touched files>` | 0 errors; 2 pre-existing warnings in `src/farmbench/tools/registry/field-work.ts` |
| `bun test tests/unit/w4-workorders.test.ts` (context check) | 9 pass, 4 pre-existing unrelated failures (frost/lightning fixtures) |
| `bun test tests/unit/runner/markets-tools.test.ts` (context check) | 3 pass, 4 pre-existing unrelated failures (missing `infoNetwork` fixture) |

### Final summary (post-remediation)

- Findings MXF-01..MXF-09: all Implemented and verified.
- Symbols with no `src/` caller in this report's scope: none (`detailedNavSync` and `flowerLotMassPathRefusal` both have live callers now).
- Runtime probes: 0 full-season dispatcher runs; targeted unit tests exercise the dispatcher and engine seams.
