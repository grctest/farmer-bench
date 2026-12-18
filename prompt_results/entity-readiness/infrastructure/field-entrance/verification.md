# Verification — field entrance (`field_entrance` infrastructure asset)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (a checked-in artifact/catalog), **runtime-probed** (an executed run), or **historical** (a prior report or changelog statement). This is a source-only audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were executed. Runtime success is not claimed anywhere.

## Persona / setup recorded

| Field | Value |
|---|---|
| Seed | `'3'` (committed fallback lens seed used by the reference artifacts) |
| Ruleset | `standard` |
| Opening scenario | `standard` / `CANONICAL_OPENING_ID` (`state-model.md`, `opening-scenarios.ts`) |
| Horizon | 365 days = 1,460 ticks = 4 phases/day (`calendar.ts#DAYS_PER_CROP_YEAR`, `clock.ts#PHASE_WINDOWS`) |

The seed is recorded for the persona only; no draws were executed. Source-derived arithmetic proves wiring, bounds, formulas and single-writer properties; it cannot prove that a dispatcher path succeeds.

## Corpus read (design intent)

All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), focused on `land-water.md` (Drainage, Farm utilities, Farm security, Parcels), `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tool-catalog.md`, `tool-plumbing.md` and `tools.md` were used as the current implementation map. `plans/` and `deferred/` were not consulted.

## Source inspected (current implementation)

Pack-specific source (all source-verified):

- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `MAX_INFRASTRUCTURE_ASSETS`, `addInfrastructureAsset`, `assertInfrastructureState`, `inspectInfrastructureAsset`, `clearLinkedStorageFailure`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `failedInfrastructureCount`, `barnCapacityLossHead`, `structureProvidesService`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`, `failedInfrastructureKinds`, `infrastructureBlocksField`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `applyFloodAssetExposure`, `advanceInfrastructureNight`, `applyStorageNightTail`.
- `src/farmbench/engine/infrastructure-service.ts` — `infrastructureDueDay`, `INSPECTION_DUE_DAY.field_entrance=180`, `infrastructureRegistrationCostCents`, `infrastructureOverdueDays`, `infrastructureServiceFactor`, `INFRASTRUCTURE_SERVICE_DERATES.field_entrance=0.8`, `infrastructureKindFactor`, `drainageAssetServiceFactor`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate`, `infrastructureAssetNavCents`, `infrastructureFailureCode`.
- `src/farmbench/tools/registry/infrastructure.ts` — `infrastructureToolEntries`, `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets`.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `TOOL_BY_NAME` uniqueness, `providerVisibleTools`, `availableToolsForState`, `REQUIRED_TOOL_ARGS`, `isAgentAdmitted`.
- `src/farmbench/tools/input-schema-fallbacks.ts` / `registry-types.ts` / `tool-codes.ts` — generated schema keys, alias normalization, registered result codes.
- `src/farmbench/engine/scheduler/index.ts` — field-block gates (active/queued/resume), `postWorkOrderCosts`, Night `runNightAutomations` call.
- `src/farmbench/engine/automation.ts#runNightAutomations` — `advanceInfrastructureNight` wiring.
- `src/farmbench/engine/events.ts` — `STRUCTURE_DAMAGE_EVENT_IDS`, asset ids to storm damage, flood exposure.
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` — `field.assetServiceFactor` consumer.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `tools/registry-work-orders.ts#createOperationWorkOrder` — `construct_infrastructure` work-order path.
- `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts#projectAssetWatch`, `observe-alerts.ts#noticeEnablingTool` — observation and alerts.
- `src/farmbench/engine/scoring.ts#computeNav/computeDetailedNav/scoreFarmRun`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` — NAV.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` → `assertInfrastructureState`; `tick.ts#runTick/CANONICAL_SYSTEM_ORDER`; `core/rng.ts#uniform`; `core/calendar.ts`.
- Utility/security seams checked for scope only: `power-system.ts#powerAvailable/generatorUsable/advancePowerNight/derivePowerAvailabilityFactor/applyPowerAvailabilityBucket`, `farm-security.ts#theftDeterrenceFactor/theftExposureFactor/THEFT_UPLIFT_BY_ASSET`, `housing.ts#failedInfrastructureKinds consumer`, `market-system.ts#failedStorageSpoilageFactor consumer`, `machinery-repair.ts#clearLinkedStorageFailure consumer`.

## Probes

None. No fixed-seed public-dispatcher probe was authorized, so runtime behavior was **not re-probed**; every dynamic claim is marked source-verified (static) rather than runtime-probed. Committed artifacts and the prior report in this folder were read as historical leads only and were not used to establish current status.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, formulas, constants, gates, invariants, callers, observation, NAV |
| committed-artifact | catalog/reference artifacts cited for the persona seed only; no economic conclusion drawn from them |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs in the prompt notes and the prior report in the target folder |

## Limits

- Source inspection proves registration, wiring, arithmetic and bounds; it cannot prove that a seeded dispatcher path succeeds.
- Economic conclusions are arithmetic on published engine constants; none establishes entity profitability for any seed.
- The two open findings are a perception-parity gap and a dead persisted seam; neither blocks the core loop, and both are source-verified.
- No source, test, catalog, config or `lat.md/` file was modified by this audit.

Back to the [pack index](README.md).
