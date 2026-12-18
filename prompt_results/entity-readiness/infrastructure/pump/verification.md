# Verification — pump (water pump infrastructure asset)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/constant), **runtime-probed** (executed run), or **historical** (earlier audit / changelog). This pack is a **source-only** audit: no `bun test`, no full check chain and no live model provider was run. A fixed-seed dispatcher probe was **not authorized**; runtime behavior is **not re-probed** and no runtime success is claimed. The recorded seed `pump-audit-2026`, ruleset `realism_v1`/`standard` and 365-day horizon are framing only, not executed evidence.

## Source and corpus inspected

Shared design corpus (non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), with the prompt's focus documents read in depth:

- `lat.md/land-water.md` — Drainage; Farm utilities / Infrastructure inventory and power; Farm security; Parcels and ownership; Water rights / irrigation hazards; lines 7, 33–37, 45, 73, 79–95 (pump kinds, stock water refusal, pump-dependent orders, Night re-check, asset watch, registration bounds).
- `lat.md/scoring.md` — NAV and outcomes: single-authority infrastructure pricer, failed/write-down buckets, power-continuity bucket consumer (line 29).
- `lat.md/finance-night.md` — Night posting order, structure wear, lifecycle wrappers (lines 5–15, 49).
- `lat.md/environmental-systems.md` — infrastructure damage, storm/flood incidents, structure damage settle in a 365-day run (lines 53–55, 71).
- `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md` — work orders, infrastructure/security tools, schema plumbing.
- `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/engine-support.md`, `lat.md/design-decisions.md`, `lat.md/error-model.md`, `lat.md/glossary.md` — state, observation, tick ordering, invariants.
- Root `README.md` and `CHANGELOG.md` (lines 75, 145, 151 — prior remediation claims treated as historical).

Pack-specific current source inspected (all **source-verified**):

- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `InfrastructureState`, `CONSTRUCT_CONDITION_GAIN_PCT`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `MAX_INFRASTRUCTURE_ASSETS`, `addInfrastructureAsset`, `inspectInfrastructureAsset`, `clearLinkedStorageFailure`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `failedInfrastructureCount`, `barnCapacityLossHead`, `structureProvidesService`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`, `failedInfrastructureKinds`, `infrastructureBlocksField`, `applyStructureWeatherDamage`, `applyStructureConstruction`, `protectAssetsFromFlood`, `applyFloodAssetExposure`, `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure`, `assertInfrastructureState`, `advanceInfrastructureNight`, `applyStorageNightTail`.
- `src/farmbench/engine/infrastructure-service.ts` — `INSPECTION_DUE_DAY` (pump 110), `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `infrastructureOverdueDays`, `infrastructureServiceFactor`, `INFRASTRUCTURE_SERVICE_DERATES`, `infrastructureKindFactor`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate`, `infrastructureAssetNavCents`.
- `src/farmbench/engine/water-operations.ts#waterSystemStatus` — pump service factor, failed pump ids, supply clamp.
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#applyIrrigateCompletion` — order-time feasibility and settlement gates.
- `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` — stock-water care penalty from failed pump.
- `src/farmbench/engine/farm-security.ts#theftUpliftForKind` — only fence/gate; pump correctly out of scope.
- `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor`, `#applyPowerAvailabilityBucket`, `#powerAvailable`, `#generatorUsable` — power seam and its NAV consumer (`src/farmbench/engine/scoring.ts#681–683`), confirmed **not** a pump dependency.
- `src/farmbench/engine/market-system.ts#...` (line 631) — `failedStorageSpoilageFactor` on the sale side.
- `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `src/farmbench/engine/scoring.ts#788` — single NAV pricer.
- `src/farmbench/engine/automation.ts#runNightAutomations` (line 556), `src/farmbench/engine/scheduler/index.ts#...` (lines 2307–2314, 965–994, 1809–1820) — Night caller and work-order gates.
- `src/farmbench/engine/events.ts` (lines 1177–1202, 1216–1222) — storm/flood damage wired with `assetIds` and `STRUCTURE_DAMAGE_EVENT_IDS`.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#233` — tick ordering and invariant hub calling `assertInfrastructureState`.
- `src/farmbench/engine/observe.ts#AssetWatchView`, `#buildObservation`, `src/farmbench/engine/observe-views.ts#projectAssetWatch`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` — observation and alert disclosure.
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` — register/inspect/repair/status/flood tools, schemas, handlers and rejection codes.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 843–869) — `construct_infrastructure` binding.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `REQUIRED_TOOL_ARGS` for the four infrastructure tools (lines 583–586), alias admission, uniqueness assertion.
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `src/farmbench/tools/registry/housing.ts`, `src/farmbench/tools/registry/finance.ts` — live consumers.

## Probes

None. No fixed-seed entity-level run and no dispatcher probe were authorized or executed; every dynamic path is labelled **not re-probed**. All conclusions are static file/symbol evidence. Committed artifacts (catalog constants, changelog) are dated evidence, not proof of today's behavior.

## Resolved since prior audit (current-source re-check)

The prior pack in this folder (dated 2026-12-16) is treated as a historical lead. Its "Resolved since audit" claims were re-derived from current source, not accepted:

- **Confirmed:** `src/farmbench/engine/events.ts` passes `assetIds` (lines 1177–1192) and wires `STRUCTURE_DAMAGE_EVENT_IDS` (lines 1181–1185); `construct_infrastructure` is keyed by `assetId` with binding validated in `src/farmbench/tools/registry/infrastructure.ts#repair_infrastructure_asset` (lines 316–344) and `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 843–869).
- **Confirmed:** `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (`src/farmbench/tools/registry/infrastructure.ts#...`, lines 877–947; `protectAssetsFromFlood` lines 1670–1735); `lastDueNoticeYearIndex` suppresses repeat due notices (`advanceInfrastructureNight` lines 3208–3220); `infrastructureAssetNavCents` delegates to the single NAV pricer (`infrastructure-service.ts#336–342`).
- **Confirmed:** registration records `conditionPct: 100` (`infrastructure.ts#225`); failure notices name ids/kinds with `repair_infrastructure_asset` (`advanceInfrastructureNight` lines 3291–3317); `noticeEnablingTool` honours `notice.enablingTool` (`observe-alerts.ts#4567–4580`).
- **Partially confirmed:** `fieldInfrastructureServiceFactor` computes and persists the general derate (`infrastructure-service.ts#210–233, 242–271`) and `waterSystemStatus` reads the pump derate (`water-operations.ts#288`), but the persisted general field factor has **no live consumer** — recorded as `PU-GENERAL-DERATE-DEAD` (Medium).
- **Still open:** observation `AssetWatchView` parity gap — recorded as `PU-STATUS-FIELD-PARITY` (Low, carry-over).
- **New:** failed-pump irrigation block for already-dispatched orders is notice-only — `PU-ACTIVE-IRRIGATION-BLOCK` (Medium).

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, constants, Night wiring, gates, NAV, invariants, observation |
| committed-artifact | published due-day/cost constants referenced from `lat.md`/catalog; changelog remediation statements |
| runtime-probed | nothing in this pack |
| historical | prior audit IDs and the prompt's "Current implementation notes (post-remediation)" |

## Limits

Source inspection proves registration, wiring, formulas and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day entity is profitable. Economic conclusions are arithmetic on published constants, not a profitable seed. No test command was run, per operator instruction.

Back to the [pack index](README.md).
