# Verification — field entrance

## Scope confirmation

Work was confined to `/workspace/farmer-bench`. Output files were written only to `entity-readiness/infrastructure/field-entrance/`. No file under `src/`, `tests/`, `catalogs/`, `config`, `lat.md/` or `plan-prompt/` was modified.

## Commands and evidence used

- Direct reads of the entity prompt, `plan-prompt/README.md`, the focused non-test design docs under `lat.md/`, root `README.md` and `CHANGELOG.md`; content search over the full non-test `lat.md/*.md` set for infrastructure-related design intent.
- Content search (`grep`) over `src/farmbench/**/*.ts` for every cited symbol, tool name and consumer; symbol table below.
- Direct reads of the core source files: `engine/infrastructure-assets.ts`, `engine/power-system.ts`, `engine/automation.ts`, `engine/events.ts`, `engine/crop-operations.ts`, `engine/tick.ts`, `engine/scoring.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/housing.ts`, `engine/scheduler/index.ts`, `engine/state/invariants.ts`, `engine/scenario.ts`, `tools/registry/infrastructure.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- Semantic search via the Lat tool returned no results (no embedding key configured); `lat check` reported failure with no detail and the `lat` CLI is not installed. No lat.md files were changed by this audit.

## Explicitly not run

`bun test`, `bun run check` (full check chain), any public-dispatcher probe, and any live model provider. Therefore no stage is marked runtime-probed and no runtime success is claimed.

## Symbol verification

| Symbol / tool | Status | Location |
|---|---|---|
| `INFRASTRUCTURE_ASSET_KINDS` | found | `src/farmbench/engine/infrastructure-assets.ts:99` |
| `infrastructureDueDay` | found | `src/farmbench/engine/infrastructure-assets.ts:202` |
| `infrastructureRegistrationCostCents` | found | `src/farmbench/engine/infrastructure-assets.ts:238` |
| `addInfrastructureAsset` | found | `src/farmbench/engine/infrastructure-assets.ts:249` |
| `assertInfrastructureState` | found | `src/farmbench/engine/infrastructure-assets.ts:1100` |
| `inspectInfrastructureAsset` | found | `src/farmbench/engine/infrastructure-assets.ts:416` |
| `advanceInfrastructureNight` | found | `src/farmbench/engine/infrastructure-assets.ts:1201` |
| `repairInfrastructureAsset` | found | `src/farmbench/engine/infrastructure-assets.ts:511` |
| `clearLinkedStorageFailure` | found | `src/farmbench/engine/infrastructure-assets.ts:483` |
| `infrastructureBlocksField` | found | `src/farmbench/engine/infrastructure-assets.ts:645` |
| `failedInfrastructureKinds` | found | `src/farmbench/engine/infrastructure-assets.ts:632` |
| `failedInfrastructureCount` | found | `src/farmbench/engine/infrastructure-assets.ts:565` |
| `structureProvidesService` | found | `src/farmbench/engine/infrastructure-assets.ts:594` |
| `failedStorageSpoilageFactor` | found | `src/farmbench/engine/infrastructure-assets.ts:610` |
| `barnCapacityLossHead` | found | `src/farmbench/engine/infrastructure-assets.ts:585` |
| `applyStructureWeatherDamage` | found | `src/farmbench/engine/infrastructure-assets.ts:661` |
| `applyStructureConstruction` | found | `src/farmbench/engine/infrastructure-assets.ts:813` |
| `applyFloodAssetExposure` | found | `src/farmbench/engine/infrastructure-assets.ts:989` |
| `CONSTRUCT_CONDITION_GAIN_PCT` | found | `src/farmbench/engine/infrastructure-assets.ts:46` |
| `FAILED_BIN_SPOILAGE_STEP` | found | `src/farmbench/engine/infrastructure-assets.ts:601` |
| `STRUCTURE_DAMAGE_EVENT_IDS` | found | `src/farmbench/engine/infrastructure-assets.ts:49` |
| `powerAvailable` | found | `src/farmbench/engine/power-system.ts:125` |
| `generatorUsable` | found | `src/farmbench/engine/power-system.ts:83` |
| `advancePowerNight` | found | `src/farmbench/engine/power-system.ts:200` |
| `lowGeneratorReserveAlert` | found | `src/farmbench/engine/power-system.ts:523` |
| `theftDeterrenceFactor` | found | `src/farmbench/engine/farm-security.ts:382` |
| `runTick` | found | `src/farmbench/engine/tick.ts:80` |
| `buildObservation` | found | `src/farmbench/engine/observe.ts` |
| `computeNav` | found | `src/farmbench/engine/scoring.ts` |
| `computeDetailedNav` | found | `src/farmbench/engine/scoring.ts` |
| `assertStateInvariants` | found | `src/farmbench/engine/state/invariants.ts:98` |
| `TOOL_REGISTRY` | found | `src/farmbench/tools/registry.ts:401` |
| `providerVisibleTools` | found | `src/farmbench/tools/registry.ts:541` |
| `exportToolSchemas` | found | `src/farmbench/tools/registry.ts:607` |
| `availableToolsForState` | found | `src/farmbench/tools/registry.ts:519` |
| `validateToolArgs` | found | `src/farmbench/runner/tool-validation.ts:39` |
| `normalizeToolArgKeys` | found | `src/farmbench/tools/registry-types.ts:311` |
| `invokeTool` | found | `src/farmbench/runner/dispatcher.ts:805` |
| `register_infrastructure_asset` | found | `src/farmbench/tools/registry/infrastructure.ts:99` |
| `inspect_infrastructure_asset` | found | `src/farmbench/tools/registry/infrastructure.ts:184` |
| `repair_infrastructure_asset` | found | `src/farmbench/tools/registry/infrastructure.ts:224` |
| `get_infrastructure_status` | found | `src/farmbench/tools/registry/infrastructure.ts:270` |
| `refuel_generator` | found | `src/farmbench/tools/registry/infrastructure.ts:536` |
| `projectInfrastructureView` | found | `src/farmbench/engine/observe-views.ts:1440` |
| `noticeEnablingTool` | found | `src/farmbench/engine/observe-alerts.ts:2083` |

## Absent symbols / missing live consumers (reported, not silently dropped)

| Missing item | Evidence |
|---|---|
| `STRUCTURE_DAMAGE_EVENT_IDS` live consumer | defined only at infrastructure-assets.ts:49-55; no caller found |
| `lowGeneratorReserveAlert` live caller | defined only at power-system.ts:523; no caller found |
| `INFRASTRUCTURE_INSPECTION_DUE` enabling-tool mapping | absent from `NOTICE_TOOL_BY_CODE` at observe-alerts.ts:1989-2080 |
| infrastructure-asset NAV bucket | absent in scoring.ts#collectRawSums / environmentalQualityBreakdown |
| storm/flood mutation of infrastructure assets | absent in applyStructureWeatherDamage / applyFloodAssetExposure |

## Label ledger

- **source-verified**: every claim in the stage documents, drawn from the current files above.
- **committed-artifact**: `lat.md/*.md` design intent, root `README.md`, `CHANGELOG.md`, and the published reference baseline noted in stage 11.
- **runtime-probed**: none.
- **historical**: none relied upon; prior audit folders were not read to establish current status.
