# Verification — lane (field-access lane infrastructure asset)

## What was verified

Every claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (from a checked-in artifact or catalog), **runtime-probed** (from an executed run), or **historical** (an earlier audit or changelog statement).

This pack is a **source-only** audit: no `bun test`, no full check chain and no live model provider were run. No fixed-seed 365-day run was executed and **no fixed-seed public-dispatcher probe was authorized** (the operator forbade tests to save compute), so runtime behavior was **not re-probed** and no dispatcher success is claimed anywhere. Committed artifacts are dated evidence, not proof that today's source behaves identically.

## Persona / frame used for evidence

- Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days per crop year (two years for the repeatability stage). No runtime probe: the seed/ruleset/scenario frame is the static analysis lens only.
- Asset: one `lane` with `infrastructureDueDay('lane') === 150`, a drainage-kind field-access lane (`INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75`, `DRAINAGE_ASSET_KINDS` includes `lane`).

## Source and corpus inspected

Shared corpus read once for this session: the non-test Markdown directly under `lat.md/` (notably `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `state-model.md`, `invariants.md`, `simulation.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, and the other module/catalog docs), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were excluded from current-status establishment. Prior reports in the target folder and sibling infrastructure packs were read as historical leads only.

Pack-specific source inspected (current `src/`):

- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `CONSTRUCT_CONDITION_GAIN_PCT = 10`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `MAX_INFRASTRUCTURE_ASSETS = 100`, `addInfrastructureAsset` (730), `inspectInfrastructureAsset` (909), `clearLinkedStorageFailure` (975), `repairInfrastructureAsset` (1003), `applyInfrastructureConstruction` (1066), `failedInfrastructureCount` (1156), `structureProvidesService` (1181), `FAILED_BIN_SPOILAGE_STEP = 0.25` (1188), `failedStorageSpoilageFactor` (1203), `failedInfrastructureKinds` (1234), `infrastructureBlocksField` (1247), `applyStructureWeatherDamage` (1307), `applyStructureConstruction` (1540), `protectAssetsFromFlood` (1670), `applyFloodAssetExposure` (1742), `assertInfrastructureState` (3021), `advanceInfrastructureNight` (3167).
- `src/farmbench/engine/infrastructure-service.ts` — `STRUCTURE_FAILED_CONDITION_PCT = 20`, `INSPECTION_DUE_DAY.lane = 150`, `infrastructureDueDay` (58), `infrastructureRegistrationCostCents` (69), `infrastructureOverdueDays` (87), `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75` (150), `DRAINAGE_ASSET_KINDS` (164), `infrastructureKindFactor` (177), `drainageAssetServiceFactor` (195), `fieldInfrastructureServiceFactor` (210), `applyInfrastructureServiceDerates` (242), `infrastructureFailureCode` (274), `infrastructureFieldGate` (302), `infrastructureAssetNavCents` (336).
- `src/farmbench/tools/registry/infrastructure.ts` — `infrastructureToolEntries` (131): register (135), inspect (261), repair (301), status (418), protect_flood_assets (845).
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (822) — `construct_infrastructure` effect keyed by `assetId`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1596) and `src/farmbench/engine/crop-completion.ts` (1754) — construct completion paths.
- `src/farmbench/engine/scheduler/index.ts` — field gate (964–995), Night automation call (2307–2314), work-order completion (2616–2622).
- `src/farmbench/engine/events.ts` — storm asset wiring (1177–1202) and Night flood exposure (1216–1222).
- `src/farmbench/engine/automation.ts#runNightAutomations` (547–557).
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (185–219) — live drainage consumer.
- `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27), `src/farmbench/engine/scoring.ts` (788–796, 949–1013).
- `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2544–2696), `ASSET_WATCH_AFFECTS_BY_KIND` (2452), `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` (4562–4581).
- `src/farmbench/engine/tick.ts#runTick` (83), `src/farmbench/engine/state/invariants.ts` (233).
- `src/farmbench/tools/registry.ts` — `providerVisibleTools` (968), `availableToolsForState` (1054), `exportToolSchemas` (1157), `TOOL_ARG_ALIASES` (583–586); `src/farmbench/tools/input-schema-fallbacks.ts:184` and `src/farmbench/tools/input-schema-fallbacks.json` (committed-artifact schema check).
- Committed-artifact cross-check: `docs/reference/tools/operations-2.json` (provider schema shape for `register_infrastructure_asset`) — used only as a dated schema artifact, not as proof of runtime behavior.

## Probes

None. No dispatcher probe was authorized and no test command was run. Every dynamic path (registration, inspection draw, Night failure, construct claim, repair, storm/flood wiring, scheduler gate, NAV fold) is marked **not re-probed**; conclusions rest on static file/symbol/constant evidence.

## Limits

- Source inspection proves registration, wiring, arithmetic, dispatch reachability predicates and invariant presence; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- Economic conclusions are arithmetic on published catalog/engine constants (100,000c registration, 15,000c repair, free inspection, 0.75 drainage floor, NAV basis/write-down), not a profitable seed; generic reference profitability does not establish lane profitability.
- The three findings are source-verified static defects/frictions; no claim is made that they manifest in an executed run.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, formulas, constants, gates, invariants, NAV fold, observation projection |
| committed-artifact | committed tool-schema artifact (`docs/reference/tools/operations-2.json`) and input-schema fallback JSON, treated as dated evidence only |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs and prompt remediation notes cross-checked in "Resolved since prior audit" |

Back to the [pack index](README.md).
