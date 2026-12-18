# Verification — The root-cellar manager (`ROOT-STORAGE-n` / `ROOT-STORE-n`)

## Evidence classes used in this pack

- **source-verified** — read from current `src/` and current catalog JSON; registration, wiring, arithmetic and gates.
- **committed-artifact** — checked-in catalog/reference artifacts (catalog JSON) used as published source truth.
- **runtime-probed** — an executed seeded run or dispatcher probe. **None in this pack.**
- **historical** — earlier audit IDs / prompt notes used only as leads.

This is a source-only audit: no `bun test`, no full check chain and no live model provider was run. No fixed-seed dispatcher probe was authorized, so runtime behavior was **not re-probed**; a source-derived defect or impossibility can be established, but no claim of dispatcher success is made anywhere.

## Shared corpus inspected

Non-test Markdown directly under `lat.md/` was surveyed for intent, with deep reads of `crop-operations.md` (Hauling and storage), `crops.md` (crop quality, potato/sugar-beet storage), `weather.md`, `land-water.md` (Farm utilities), `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus `invariants.md`, `scoring.md`, `state-seams.md`, `validity-evidence.md`. Root `README.md` and `CHANGELOG.md` were read. `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

## Pack-specific source inspected

Registry / plumbing:
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#isAgentAdmitted`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `#VALIDATION_ARG_KEYS`, `#fallbackInputSchema`, `#mutationToolArgKeys`, `#withRequiredArgs`, `#canonicalizeProviderSchema`
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (boundary validation at 1361–1381; `assertStateInvariants` at 1620), `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`
- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`, `#GENERATED_TOOL_ARG_ALIASES`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`, `#ENV_READINESS_HANDLER_ARG_KEYS`; `src/farmbench/tools/input-schema-fallbacks.json`

Root-store creation / capacity / units:
- `src/farmbench/tools/registry/operations.ts#operationsToolEntries` / `build_root_storage`
- `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `store_root_crop`, `configure_root_store`, `manage_storage` (`protect_clamp`), `store_grain`, `findOrCreateRootStructure`, `rootMoveResult`, `storageCapacityWorkOrderBlock`
- `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`, `#rootQuantityFromCwt`, `#isRootWeightUnit`, `#rootCwtToBuEquivalent`, `#rootStoreBuildQuoteCents`, `#ROOT_STORE_BUILD_OWNER_HOURS`, `#nextRootStructureId`, `#rootStructureConditionFactor`, `#fundRootStore`, `#rootOccupancyCwt`, `#storageAirForDay`, `#storageCapacityAvailable`, `#advanceWetHoldingClocks`, `#consumeInventoryQuantity`, `#storageOverflowBu`

Quality / weather / infrastructure:
- `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `#rootHoldingDays`, `#rootHoldingWindowStatus`, `#rootHoldingAlerts`, `#rootFrostExposureLossPct`, `#applyRootFrostExposure`, `#protectClampLot`, `#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `#SUGAR_BEET_QUALITY_BANDS`, `#rootCellarConditionMultiplier`, `#potatoCellarRotSharePct`, `#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`, `#regradedRootGrade` (via `application-constraints.ts`)
- `src/farmbench/engine/agronomy.ts` Night decay + frost (2194–2210)
- `src/farmbench/engine/market-system.ts` (root single-writer skip at 606–611; `failedStorageSpoilageFactor` at 631)
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#protectAssetsFromFlood`, `#failedStorageSpoilageFactor`, `#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `#applyStructureConstruction`, `#structureProvidesService`
- `src/farmbench/engine/events.ts#applyStructureWeatherDamage` caller (1177–1202)
- `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#aerationEquilibriumMoisturePct`; `src/farmbench/tools/registry/observability.ts#aerationEquilibriumMoisturePct` caller
- `src/farmbench/engine/scenario.ts#STRUCTURES`, `src/farmbench/engine/state/storage-state.ts#StructureState` / `InventoryStorageQualityState`

Repair / resale / NAV:
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`, `repair_structure`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (resolved COMMON-08)
- `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `sell_structure`, `structureInUse`, `structureSaleGrossCents`
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#structureResaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`
- `src/farmbench/tools/registry/machinery-auction.ts`, `#quotes.ts` auction callers
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertStorageAssignments`

Observation / sale price:
- `src/farmbench/engine/observe.ts#buildObservation` (root alerts at 456–511)
- `src/farmbench/engine/observe-views-slices.ts#grainStorageView` (root cwt/cure rows), `observe-views.ts#coldStore` view
- `src/farmbench/engine/observe-alerts.ts` root/clamp enabling hints
- `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`, `#marketPriceUnit`, `#DEFAULT_MARKET_PRICE_UNIT`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#bushelOnlyLotBlock`, `#GRADE_DISCOUNTS`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (catalog-unit price derivation at 451–476)
- `src/farmbench/catalog/data/grain-handling.json`, `crops/potato.json`, `crops/sugar_beet.json` (committed-artifact)

## Probes

None. No dispatcher probe, no fixed-seed 365-day run and no test command were executed (operator restriction). All dynamic paths are marked source-verified static traces or not re-probed.

## Limits

- Source inspection proves registration, handler wiring, schema admission, arithmetic and invariants; it cannot prove that a seeded dispatcher path succeeds or that a full season reaches terminal state.
- Economic conclusions are arithmetic on published catalog/engine constants; they are not evidence of root-storage profitability.
- The prior report in this folder was treated as a historical lead; stage verdicts and findings were re-derived from current source. As instructed, a *Resolved since prior audit* subsection is provided in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
