# Verification — tile-drainage-farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/land-water.md`, `crops.md`, `weather.md`, `finance.md`, `scoring.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `environmental-systems.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/infrastructure.ts#infrastructureToolEntries`, `tools/registry/water-operations.ts#waterOpsToolEntries`, `tools/registry/observability.ts#observabilityToolEntries`, `registry.ts#TOOL_REGISTRY#availableToolsForState#exportToolSchemas`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/tile-drainage.ts` (install/drainage/trafficability/blowout/repair), `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `engine/water-operations.ts#setDrainageOutlet#setDrainageBlocked#controlledDrainageRetention`, `engine/agronomy.ts#createAgronomySystem`, `engine/soil.ts#isTrafficable`, `engine/work-windows.ts#assessWorkWindow`, `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS#infrastructureBlocksField#advanceInfrastructureNight#assertInfrastructureState`, `engine/automation.ts#runNightAutomations`, `engine/scheduler/index.ts#runScheduler`, `engine/observe.ts#buildObservation`, `engine/observe-views.ts#projectFieldBlocks`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeDetailedNav`, `engine/state/invariants.ts#assertStateInvariants`, `engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **M-63-1 open:** `settleFieldWeatherAndSoil` creates an unbound `construct/repair_tile` order; no repair-tile activation alias; `repairPending` suppresses further rolls while drainage stays throttled. The order is generically activatable with machine+operator.
- **M-63-2 open:** no drainage lens in `V6_PERSONA_LENS_IDS`; profitability unmeasured.
- **L-63-1 / TD-01 / TD-03 closed:** drainage projection fields, design bounds, and Night caller are present in current source.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Workable-day gains and erosion/sediment effects traced but not measured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/agronomy-field-weather.ts#blowoutProbabilityForField, tools/registry/infrastructure.ts#repair_tile (919-985). New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
