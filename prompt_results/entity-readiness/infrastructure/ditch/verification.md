# Verification — ditch (drainage conveyance infrastructure asset)

## Evidence classes used

| Class | Used for |
|---|---|
| **source-verified** | All registry entries, handlers, engine mutations, formulas, constants, call sites, schemas, gates and persistence paths cited in this pack. |
| **committed-artifact** | None relied upon. The published lens seed `3` and golden artifacts were not used to establish current behavior. |
| **runtime-probed** | Nothing. No dispatcher run, no `bun test`, no check chain, no live provider. |
| **historical** | The prior report in this folder and the prompt's "Current implementation notes (post-remediation)" — treated as leads only, never as proof of current status. |

Every material claim in the stage documents is labelled **source-verified**. Runtime behavior was **not re-probed**: the optional fixed-seed public-dispatcher probe was skipped (no explicit operator authorization in this run), so no dynamic path is claimed to succeed.

## Persona / frame recorded

- Seed `ditch-audit-1` (persona frame only — not executed); ruleset `standard`; opening `standard`; horizon 365 days per crop year, two crop years considered for the repeatability stage.
- Entity: one `ditch` asset, due day 90, drainage conveyance. Dependent machinery/buildings/storage/crops/security were read only at ditch seams.

## Design corpus inspected (non-test only)

All non-test Markdown directly under `lat.md/` (the module map `lat.md/lat.md`, `agent-memory`, `api-barrels`, `architecture`, `catalog*`, `cli*`, `community-welfare`, `compliance-trade`, `core-primitives`, `crop-operations`, `crops`, `design-decisions`, `engine-support`, `enterprise-economics`, `environmental-systems`, `error-model`, `events-markets`, `finance*`, `flowers`, `glossary`, `information-programs`, `invariants`, `land-water`, `lat.md`, `livestock*`, `machinery-labor`, `marketing-channels`, `nutrient-herd-detail`, `operator-dashboard`, `persistence*`, `precision-agronomy`, `provenance-integrity`, `providers`, `public-api`, `runner-internals`, `runner-scripts`, `scheduler`, `scripts-and-tooling`, `season-workflows`, `scoring`, `simulation`, `spatial-internals`, `spatial-realism`, `state-model`, `state-seams`, `testing`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `validity*`, `weather`, `web-client`), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded from status determination.

Focus docs read in full: `land-water.md` (Drainage, Farm utilities, Farm security, Parcels), `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`.

## Pack-specific source inspected (current `src/`)

- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS` (162), `CONSTRUCT_CONDITION_GAIN_PCT` (111), storm/flood caps (123/126) and `STRUCTURE_DAMAGE_EVENT_IDS` (114), `addInfrastructureAsset` (730), `inspectInfrastructureAsset` (909), `clearLinkedStorageFailure` (975), `repairInfrastructureAsset` (1003), `applyInfrastructureConstruction` (1066), `failedInfrastructureCount` (1156), `barnCapacityLossHead` (1172), `structureProvidesService` (1181), `FAILED_BIN_SPOILAGE_STEP`/`failedStorageSpoilageFactor` (1188/1203), `failedInfrastructureKinds` (1234), `infrastructureBlocksField` (1247), `applyStructureWeatherDamage` (1307), `applyStructureConstruction` (1540), flood exposure (1755/1821), `assertInfrastructureState` (3021), `advanceInfrastructureNight` (3167).
- `src/farmbench/engine/infrastructure-service.ts` — `INSPECTION_DUE_DAY.ditch = 90` (42), `infrastructureDueDay` (58), `infrastructureRegistrationCostCents` (69), `infrastructureOverdueDays` (87), `infrastructureServiceFactor` (108), `INFRASTRUCTURE_SERVICE_DERATES.ditch = 0.45` (148), `DRAINAGE_ASSET_KINDS` (164), `infrastructureKindFactor` (177), `drainageAssetServiceFactor` (195), `fieldInfrastructureServiceFactor` (210), `applyInfrastructureServiceDerates` (242), `infrastructureFieldGate` (302), `infrastructureAssetNavCents` (336).
- `src/farmbench/tools/registry/infrastructure.ts` — `register_infrastructure_asset` (135), `inspect_infrastructure_asset` (261), `repair_infrastructure_asset` (301), `get_infrastructure_status` (418), `protect_flood_assets` (845), `get_drainage_status` (956).
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (822) — `construct_infrastructure` effect keyed by `assetId` (843–868) with published `conditionGain` 10.
- `src/farmbench/engine/tile-drainage.ts` — `FieldDrainage.assetServiceFactor` (51), `effectiveDrainageCoefficientMmPerDay` (185/194), `drainedWaterloggingFactor` (294); `src/farmbench/engine/agronomy-field-weather.ts` (312) and `src/farmbench/engine/observe-views.ts` (3615/3671) confirm the live consumption chain.
- `src/farmbench/engine/events.ts` — storm loop passes `assetIds` into `applyStructureWeatherDamage` (1189) and calls `applyFloodAssetExposure` (1217).
- `src/farmbench/engine/scheduler/index.ts` — `infrastructureBlocksField` consumers (972, 1250, 1812, 1890), `postWorkOrderCosts` (2127).
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` (40), `src/farmbench/engine/housing.ts` (589), `src/farmbench/tools/registry/housing.ts` (319), `src/farmbench/tools/registry/machinery-logistics.ts` (1512), `src/farmbench/engine/market-system.ts` (631), `src/farmbench/tools/registry/storage.ts` (2435) — confirm which failed-asset readers are live and which kinds they gate.
- `src/farmbench/engine/scoring.ts` — `computeDetailedNav` sums `infrastructureAssetNavValueCents` once into `structures` (788–796, 858); `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27) is the single pricer.
- `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2544) and `src/farmbench/engine/observe.ts#buildObservation` (4013).
- `src/farmbench/engine/automation.ts` — `advanceInfrastructureNight` caller (556); `src/farmbench/engine/state/invariants.ts` — `assertInfrastructureState` caller (233); `src/farmbench/engine/tick.ts` — `events` in `CANONICAL_SYSTEM_ORDER` (29) and invariant check in `runTick`.
- `src/farmbench/engine/power-system.ts` — `derivePowerAvailabilityFactor` (193)/`applyPowerAvailabilityBucket` (217) confirmed as the power-domain NAV producer only; not credited to the ditch.

## Probes

None. No dispatcher probe, no seed replay, no `bun test`, no live model provider. All 11 stages are source-derived; runtime success is never claimed.

## Limits

- Source inspection proves registration, wiring, arithmetic, schema and call paths; it cannot prove that a seeded dispatcher path succeeds, that a particular seed's inspection draw fails, or that a 365-day season reaches a profitable terminal state.
- Economic conclusions are arithmetic on published constants (registration 100,000c, repair 15,000c, NAV basis × condition − one failure write-down), not a profitable seed.
- The optional `yardRunoffTowardDitch` / `DrainageContainmentInput` seam is dormant on the standard Night path; it was not credited as part of the ditch loop.

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) was treated as a historical lead. Its "Fully functional" verdicts are **not** carried forward as current status; each was re-derived from today's `src/`. The prompt's post-remediation notes were cross-checked and the following are confirmed present in current source (source-verified), so they are **not** re-reported as open findings:

- `events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` (events.ts:1177–1195); construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `registry/infrastructure.ts:316–345`.
- `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (registry/infrastructure.ts:877–946); `lastDueNoticeYearIndex` suppresses repeat due notices (infrastructure-assets.ts:3208–3219); `infrastructureAssetNavCents` delegates to the single NAV pricer (infrastructure-service.ts:336).
- Registration records `conditionPct: 100` (registry/infrastructure.ts:225); the failed-asset field block names ids/kinds and `repair_infrastructure_asset` in `scheduler/index.ts:977–994`; `observe-views.ts:2679–2683` honours `notice.enablingTool`/pause tools.
- `drainageAssetServiceFactor` persists a real drainage service derate (infrastructure-service.ts:195/265) consumed by tile drainage; no second divergent NAV pricer is loaded by `scoring.ts#computeNav`.
- Newly cited current authorities (`infrastructure-service.ts#fieldInfrastructureServiceFactor`, `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`) were checked; the former is the subject of finding DI-GENERAL-DERATE-DEAD because its persisted result has no live reader.

Two historical caveats from the prompt notes remain true and are recorded in this pack: no fixed-seed entity-level economics evidence exists, and the observation asset-watch rows carry fewer fields than `get_infrastructure_status` (finding DI-STATUS-FIELD-PARITY).

Back to the [pack index](README.md).
