# Verification — beneficial-insects-farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/precision-agronomy.md`, `crops.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/greenhouse.ts#greenhouseToolEntries`, `registry.ts#TOOL_REGISTRY#exportToolSchemas`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME#fallbackArgKeysFor`, `registry-types.ts#TOOL_ARG_ALIASES#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/beneficials.ts` (profiles, release, suppression, crop gate, cap), `engine/agronomy.ts#fieldPestSuppression#fieldPestQuality#createAgronomySystem`, `engine/pests.ts#PEST_PROFILES#advancePestPressure#pestTreatmentDecision`, `engine/greenhouse-climate.ts` (release/disease/Night), `engine/labor-system.ts#createLaborSystem`, `engine/crop-operations.ts#applySprayWorkOrder`, `engine/crop-interventions.ts#reiEntryOutcome`, `engine/application-constraints.ts#checkApplicationLabel`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/ledger.ts#postLedgerEntry`, `engine/state/invariants.ts#assertStateInvariants`, `engine/state/invariants-extra.ts#assertExpansionState`, `engine/scoring.ts#scoreFarmRun`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **M-61-1 open:** `fieldPestSuppression` has no `activePestIds` parameter and calls the helper with three args (`agronomy.ts:451`); the helper's 4th parameter has no production caller.
- **L-61-2 open:** `releaseGreenhouseBeneficials` increments a bare capped integer; `advanceGreenhouseNight` does not date or reset it.
- **H-61-1 / M-61-2 / M-61-3 closed:** crop-relevant suppression, observation profile discovery, and active-before-cap pruning are present in current source.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Spray-interplay avoided costs (REI/drift/resistance/coverage/fuel) are traced in code but not measured for this persona.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/agronomy.ts#fieldPestSuppression (509-527) and its settlement caller (1255-1262); engine/beneficials.ts#cropRelevantBeneficialSuppression (320-342)/#beneficialSuppression; engine/greenhouse-climate.ts#advanceGreenhouseNight (313-407) and #releaseGreenhouseBeneficials (454-470). New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
