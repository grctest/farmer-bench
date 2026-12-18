# Verification - culvert (culvert infrastructure asset)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog or generated fallback data), **runtime-probed**, or **historical** (an earlier audit/changelog statement). This is a source-only audit: no `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe were run, by operator instruction. **Runtime behavior was not re-probed**; no dynamic path is claimed to succeed, and economic figures are source-derived arithmetic, not a profitable seed.

## Persona / evidence context

Fixed seed recorded for bookkeeping: `nav-probe`; ruleset `realism_v1`; opening `standard` (no culvert in `OPENING_INFRASTRUCTURE`, so the entity is agent-registered); horizon 365 days / `yearIndex 0` (1,460 ticks). No dispatcher call was made with this seed.

## Source and corpus inspected

Shared design corpus: the non-test Markdown directly under `lat.md/` (focused on `land-water.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus the other module maps), and root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded for status; `plans/` and `deferred/` were not used.

Pack-specific source inspected:

- `src/farmbench/engine/infrastructure-assets.ts` (constants, `INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `assertInfrastructureState`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyInfrastructureConstruction`, `applyStructureConstruction`, `failedInfrastructure*`, `infrastructureBlocksField`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `advanceInfrastructureNight`, `applyStorageNightTail`)
- `src/farmbench/engine/infrastructure-service.ts` (`infrastructureDueDay`, registration cost, `infrastructureOverdueDays`, service derates, `drainageAssetServiceFactor`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate`, `infrastructureAssetNavCents`)
- `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; `src/farmbench/engine/scoring.ts` (`computeNav` bucket fold, NAV labels/producers)
- `src/farmbench/engine/events.ts#applyEventEffects` (storm/flood wiring); `src/farmbench/engine/automation.ts#runNightAutomations`; `src/farmbench/engine/scheduler/index.ts` (field gates, Night automations, completion loop)
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `agronomy.ts`, `soil.ts`, `housing.ts`, `field-work-irrigation-gates.ts`, `farm-security.ts`, `power-system.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `state/invariants.ts`, `scenario.ts`
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `tools/registry/scheduler.ts#start_work_order`, `tools/registry/schema-extras.ts#schemaWithExtraArgs`, `tools/registry-work-orders.ts#createOperationWorkOrder`, `tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `tools/registry-types.ts` (`normalizeToolArgKeys`, `TOOL_ARG_ALIASES`), `tools/input-schema-fallbacks.json`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts`
- Prior pack in the same folder, read only as a **historical** lead for finding IDs and probes.

## Probes

None. No fixed-seed public-dispatcher probe was authorized and none was executed; all dynamic paths are marked not re-probed. No test command or check chain was run.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | constants, registry entries/schemas, handlers, engine mutations, Night/tick callers, notices, NAV fold, invariants |
| committed-artifact | `input-schema-fallbacks.json`, `lat.md` maps, `events.json` hazard probabilities |
| runtime-probed | nothing in this pack |
| historical | prior CU-STATUS-FIELD-PARITY finding and the post-remediation notes cross-checked in `findings-and-fixes.md` |

## Limits

Source inspection proves registration, wiring, formulas, gates, schemas and posting structure; it cannot prove that a seeded dispatcher path succeeds, that a rejection is returned as expected at runtime, or that a harvest/quality delta materializes. The fixed-seed 365-day reconciliation in stage 11 is arithmetic on published constants, not a run. No entity-level profitability or harness-fault absence is claimed.

Back to the [pack index](README.md).
