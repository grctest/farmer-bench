# Verification — mixed flower + oilseed sunflower farmer

## Audit configuration (recorded for every claim)

| Field | Value |
| --- | --- |
| Seed | `1` (recorded, **not executed**) |
| Ruleset | `realism_v1` (per design-doc default: 1 m grid, zones/grid enabled via `SPATIAL_DEFAULTS`) |
| Opening scenario / state | `standard` opening farm (two zoned fields, owner-only labor) |
| Active domains | observe, field_work, markets, storage, scheduler, finance, machinery, labor, livestock (not used by persona) |
| Horizon | 365 days / 1,460 ticks / 4 phases per day |
| Runtime probe | **Skipped** — operator forbade the fixed-seed public-dispatcher probe and all test commands; runtime behavior **not re-probed** |
| Model provider | **Not invoked** |

## Evidence legend

- **source-verified** — derived by reading current `src/farmbench` files and grepping for live callers. This is the dominant class in this audit.
- **committed-artifact** — dated design docs (`lat.md/**`), `catalog/data/**`, README/CHANGELOG. Treated as dated evidence, not proof that today's source behaves identically.
- **runtime-probed** — none in this audit.
- **historical** — prior `prompt_results/**` reports used only to locate candidate symbols/probes; they cannot establish current status.

Source-derived arithmetic was used only to (a) prove the florist premium is capped (MX-FF-07) and (b) prove the flower heat grade branch has no production caller (MX-AUD-02). Neither asserts a dispatcher success.

## Symbol → owner file map (all confirmed present in current source)

| Named symbol | Current owner |
| --- | --- |
| `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `findTool` | `src/farmbench/tools/registry.ts` |
| `validateToolArgs`, caller-attestation drop | `src/farmbench/runner/tool-validation.ts` |
| `normalizeToolArgKeys`, `TOOL_ARG_ALIASES` | `src/farmbench/tools/registry-types.ts` |
| `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts` |
| `invokeTool`, `invokeToolCore`, `idempotencyKey`, `clampSleepToHorizon` | `src/farmbench/runner/dispatcher.ts` |
| `CROP_IDS`, `FLOWER_CROP_IDS`, `CropIdSchema` | `src/farmbench/catalog/schemas.ts` |
| `varietiesForCrop`, `rankVarieties`, `rankVarietiesCanonical`, `SEASON_GDD_PER_DAY` | `src/farmbench/engine/varieties.ts` |
| `seedRateSeedsPerAcre` | `src/farmbench/catalog/seed-populations.ts` |
| `FLOWERING_HEAT_RULES`, `floweringHeatYieldFactor` | `src/farmbench/engine/timing-curves.ts` |
| `observabilityToolEntries`, `get_field_status`, `get_variety_ranking`, `get_market_offers` | `src/farmbench/tools/registry/observability.ts`, `observe.ts` |
| `recordCropPlan` | `src/farmbench/engine/crop-plan.ts` |
| `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex` | `src/farmbench/engine/field-history.ts` |
| `assertHistoryAndGradedLots` | `src/farmbench/engine/state/invariants-extra.ts` |
| `createLaborSystem`, `dailyLaborCycle` | `src/farmbench/engine/labor-system.ts` |
| `runScheduler` | `src/farmbench/engine/scheduler/index.ts` |
| `applyCropWorkOrderCompletion`, `applyFlowerHarvestCompletion` | `src/farmbench/engine/crop-completion.ts` |
| `applyHarvestCompletion` | `src/farmbench/engine/crop-completion-harvest.ts` |
| `performanceScore` | `src/farmbench/engine/worker-performance.ts` |
| `consumeInventoryQuantity`, `isRootWeightUnit` | `src/farmbench/engine/storage-logistics.ts` |
| `rawLotQuantityKg` | `src/farmbench/engine/value-added-processing.ts` |
| `harvestedYield` | `src/farmbench/engine/yield.ts` |
| `processHarvestLot` | `src/farmbench/engine/postharvest.ts` |
| `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries` | `src/farmbench/tools/registry/markets.ts`, `market-channels.ts`, `markets-specialty.ts` |
| `settledLotPriceCents`, `bushelOnlyLotBlock`, `GRADE_DISCOUNTS` forwarding | `src/farmbench/engine/market-sale-paths.ts` |
| `identityPreservedSettlementCents`, `cleanoutComplete` | `src/farmbench/engine/specialty-contracts.ts` |
| `buyerStandingBlock`, `getBuyerStanding` | `src/farmbench/engine/buyer-standing.ts` |
| `buildObservation` | `src/farmbench/engine/observe.ts` |
| `domainObservationAlerts` | `src/farmbench/engine/observe-alerts.ts` |
| `postLedgerEntry`, `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` |
| `scoreFarmRun`, `computeNav`, `computeDetailedNav`, `NAV_BUCKET_BASES`, `NAV_BUCKET_PRODUCERS` | `src/farmbench/engine/scoring.ts` |
| `detailedNavSync`, `navFor` | `src/farmbench/engine/state/nav.ts` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` |
| `flowerHarvestReady`, `isFlowerCropId`, `isFlowerLot`, `flowerBunchesToPounds`, `FLOWER_SALE_UNIT`, `FlowerCuttingState` | `src/farmbench/engine/flower-contract.ts` |
| `flowerHarvestGrade`, `evaluateFlowerQuality`, `advanceFlowerQuality` | `src/farmbench/engine/flower-quality.ts` |
| `harvestQualityOverlay` | `src/farmbench/engine/crop-quality.ts` |
| `floristDemandCapBunches`, `flowerEnterpriseBudget`, `advanceFlowerEnterpriseNight`, `flowerLotMassPathRefusal` | `src/farmbench/engine/flower-enterprise.ts` |
| `flowerCoolingGate`, `flowerCoolerCapacityGate`, `FLOWER_COOLER_CAPITAL_CENTS` | `src/farmbench/engine/infrastructure-assets.ts` |

No invented symbols were used. Specifically, the prompt-forbidden inventions (`mixedFlowerSunflowerState`, `flowerBunchLot`, `flowerBlockId`, `floristSunflowerSplit`) do not appear in this report.

## Claim classification by stage

| Stage | Primary class | Key files read | Result |
| --- | --- | --- | --- |
| 1 Orientation | source-verified | `tools/registry/observe.ts`, `observability.ts`, `engine/markets.ts` | Pass |
| 2 Separate IDs | source-verified | `catalog/schemas.ts`, `engine/flower-contract.ts`, `engine/varieties.ts`, `engine/crop-completion.ts`, `catalog/data/varieties/varieties.json` | Pass |
| 3 Shared field/rotation | source-verified | `engine/field-history.ts`, `crop-plan.ts`, `crop-quality.ts`, `invariants-extra.ts` | Pass |
| 4 Shared labor/scheduling | source-verified | `engine/labor-system.ts`, `scheduler/index.ts`, `crop-completion.ts`, `labor.ts` | Pass |
| 5 Bunch vs pound | source-verified | `engine/crop-completion.ts`, `storage-logistics.ts`, `value-added-processing.ts`, `harvest.ts`, `crop-quality.ts`, `flower-quality.ts` | Partial (MX-AUD-02) |
| 6 Channel separation | source-verified | `tools/registry/market-channels.ts`, `markets-specialty.ts`, `engine/market-sale-paths.ts`, `buyer-standing.ts`, `catalog/data/markets/markets.json` | Partial (MX-FF-06) |
| 7 Profit allocation | source-verified | `engine/ledger.ts`, `market-sale-paths.ts`, `flower-enterprise.ts`, `scoring.ts`, `state/nav.ts` | Partial (MX-FF-07, MX-07) |
| 8 Repeatability | source-verified | `engine/flower-contract.ts`, `crop-zones.ts`, `harvest-summary.ts`, `runner/dispatcher.ts`, `state/invariants.ts` | Pass (source level) |

## What was explicitly NOT verified

- No `bun test`, npm/bun test command, CI check, or harness was run (operator prohibition).
- No public-dispatcher probe with seed 1 (or any seed) was executed; no tool was invoked against a live run.
- No model provider / LLM API was called.
- No assertion is made that a full 365-day mixed-enterprise run reaches terminal state, avoids harness faults, or turns a profit. Committed golden/reference artifacts (e.g. `docs/reference/scripted-year-baseline.json`) are dated evidence for generic personas/lenses only and are explicitly not accepted as proof for this persona.
- Source code, tests, catalogs, config and `lat.md/` were not modified; this audit wrote only the report markdown files in `prompt_results/agent-readiness-v6/mixed-flower-oilseed-farmer/`.

## Resolved items re-checked (not open)

MX-04 (`varieties.json` flower rows → `rankVarietiesCanonical`), MX-05 (`FL-` prefix), MX-06 (`flower_cull` vs `oil_crush`), AUD-03 (`buyerStandingBlock`) were re-verified against current source and are recorded in `findings-and-fixes.md#Resolved-since-prior-audit`. AUD-02's original premise is false in current source; its live residue is MX-AUD-02. MX-07 is confirmed open at `scoring.ts#NavBreakdown`/`#computeDetailedNav` and `state/nav.ts#detailedNavSync`.
