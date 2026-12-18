# Verification — The flower cooler (`flower_cooler`)

## Evidence classes

Every material claim in this pack is labelled **source-verified** (read from current `src/` or current `lat.md/`), **committed-artifact** (checked-in catalog/reference row), **runtime-probed** (executed run), or **historical** (an earlier audit or changelog statement). This pack contains no `runtime-probed` claims.

## What was verified

- All 13 stage loops were traced registry → availability → handler → engine mutation → scheduler/Night caller → observation → ledger/scoring → invariant.
- Every named helper in the prompt was searched for live callers; helpers with no caller are reported as such.
- Success, rejection and rollback branches were read at source; success paths are labelled source-verified, never runtime success.

## Corpus inspected

Design docs read (non-test Markdown directly under `lat.md/`, with emphasis on the prompt's focus set): `state-seams.md`, `state-model.md`, `crop-operations.md`, `flowers.md`, `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `scoring.md`, `enterprise-economics.md`, `marketing-channels.md`, `lat.md`; plus root `README.md`. `CHANGELOG.md` was searched for `flower.?cooler|cooler|hold_flowers|flowerCooling|COOLER_FULL|COOLING_REQUIRED` and returned no matches (source-verified via grep). `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and `deferred/` were not used to establish status.

## Pack-specific source inspected

| Source | Symbols / regions |
|---|---|
| `src/farmbench/engine/infrastructure-assets.ts` | `INFRASTRUCTURE_ASSET_KINDS`, `FLOWER_COOLER_CAPITAL_CENTS`, `FLOWER_COOLER_BUILD_SPEC`, `COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE`, `flowerCoolerStructures`, `flowerCoolerLoadBunches`, `flowerCoolingGate`, `flowerCoolerCapacityGate`, `flowerLotHoldingFailed`, `buildFlowerCoolerStructure`, `flowerCoolerOperatingCostCents`, `postFlowerCoolerOperatingCost`, `addInfrastructureAsset`, `inspectInfrastructureAsset`, `clearLinkedStorageFailure`, `repairInfrastructureAsset`, `structureProvidesService`, `flowerCoolerSpoilageFactor`, `failedStorageSpoilageFactor`, `failedInfrastructureKinds`, `infrastructureBlocksField`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `assertInfrastructureState`, `advanceInfrastructureNight` |
| `src/farmbench/engine/infrastructure-service.ts` | `STRUCTURE_FAILED_CONDITION_PCT`, `FLOWER_COOLER_DUE_DAY`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate` |
| `src/farmbench/engine/crop-quality.ts` | `advanceStoredCropQuality` (flower branch ~1264–1364), `produceHoldingProfileForCrop` |
| `src/farmbench/engine/flower-quality.ts` | `evaluateFlowerQuality`, `advanceFlowerQuality`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`, `persistedFlowerSaleGrade` |
| `src/farmbench/engine/flower-enterprise.ts` | `settleFloristDemand`, `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `coolerPostings`, `advanceFlowerEnterpriseNight`, `flowerLotHoldingFailed` consumer |
| `src/farmbench/engine/agronomy.ts` | `advanceStoredCropQuality` Night caller (~2196) |
| `src/farmbench/engine/market-system.ts` | `postFlowerCoolerOperatingCost` Night caller (~551); `failedStorageSpoilageFactor` grain-shrink consumer (~631); non-grain skip (~612) |
| `src/farmbench/engine/events.ts` | `applyStructureWeatherDamage` storm caller (~1189) |
| `src/farmbench/engine/automation.ts` | `advanceInfrastructureNight` caller (~556) |
| `src/farmbench/engine/labor-system.ts` | `advanceFlowerEnterpriseNight` caller (~534) |
| `src/farmbench/engine/market-sale-paths.ts` | `GRADE_DISCOUNTS` alias, `settledLotPriceCents`, `lotQualityPricingInputs` |
| `src/farmbench/engine/scoring.ts`, `scoring-nav-helpers.ts`, `machinery.ts` | `computeNav`, `computeDetailedNav`, `structureNavBasisCents`, `assembleNav`, `infrastructureAssetNavValueCents`, `resaleValueAtCondition`, `structureResaleValueAtCondition`, `auctionSettlement` |
| `src/farmbench/engine/state/storage-state.ts`, `invariants.ts`, `invariants-sensing-marketing-water.ts` | `StructureState`, `assertStorageAssignments`, `assertInfrastructureState`, lot setpoint bounds |
| `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts` | `buildObservation`, `flowerCoolerAlerts`, `NOTICE_TOOL_BY_CODE`, `noticeEnablingTool` |
| `src/farmbench/engine/enabling-tool-aliases.ts`, `enabling-tool-integrity.ts` | `ENABLING_TOOL_NAME_ALIASES`, `parseToolReference` |
| `src/farmbench/tools/registry.ts`, `tools/registry/storage.ts`, `structures.ts`, `market-channels.ts`, `diversification.ts`, `machinery-repair.ts`, `infrastructure.ts`, `observability.ts`, `tool-codes.ts` | `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `holdFlowers`, `holdProduce`, `storageToolEntries`, `structuresToolEntries`, `sell_direct`, `settle_florist_demand`, `repair_structure`, `repair_infrastructure_asset`, `get_storage_status`, `TOOL_RESULT_CODE_LITERALS`, `DOMAIN_REJECTION_CODES`, `isKnownToolCode` |
| `src/farmbench/runner/dispatcher.ts` | `invokeToolCore` result-code guard (~1575) |

## Probes

None. No fixed-seed public-dispatcher probe was authorized and no test command was run, so all dynamic paths are **not re-probed**. Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds. In particular, the Critical code-registration finding is derived from the dispatcher's deterministic branch on `isKnownToolCode`, not from an executed call.

## Persona record

- Seed `fc-audit-2026-12-18` (fixed, recorded, **not executed**).
- Ruleset `standard`; opening `standard` canonical scenario with no pre-built cooler; horizon 365 days / 1,460 ticks.
- No reference/scripted profitability result was used as evidence for this asset.

## Limits

- Economic viability is **not verifiable** without a fixed-seed 365-day run; the arithmetic here (capital 400,000c, default energy 1,485c/day + handling 225c/day, auction fees 3 % + 15,000c, florist price per bunch) is published-constant arithmetic only.
- Historical audit IDs in the prompt notes were cross-checked against current source and are listed under "Resolved since prior audit"; they are not treated as current evidence.
- UI/game-only files (`src/_astro/**`, `src/_elysia/**`) were read only to confirm that `coldStore` and the cooler rejection codes are consumed there, not as settlement authorities.

## Evidence class usage

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, dispatcher code branch, NAV arithmetic |
| committed-artifact | `FLOWER_COOLER_BUILD_SPEC` constants and catalog class `ornamental` as checked-in source rows |
| runtime-probed | nothing in this pack |
| historical | prior audit IDs F-C1…F-C6 / FC2-* and the current implementation notes in the prompt |

Back to the [pack index](README.md).
