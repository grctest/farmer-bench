# Verification — vertebrate-pest-farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/precision-agronomy.md`, `crops.md`, `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/registry/wildlife.ts#wildlifeToolEntries` (scout/status/install), `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#exportToolSchemas`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/wildlife.ts#WILDLIFE_PROFILES#WILDLIFE_CONTROLS#wildlifePressure#wildlifeObservation#recordWildlifeObservation#installWildlifeControl#controlEfficacy#wildlifeFieldFactor#freshWildlifeObservation#wildlifeTreatmentDecision#observedWildlifePressure#wildlifeAlerts#wildlifeCropDamageComplaint`, `core/rng.ts#RNG_STREAMS` (isolated `wildlife` stream), `agronomy.ts#fieldPestQuality#createAgronomySystem`, `community.ts#COMMUNITY_COMPLAINT_KINDS#recordNeighbourComplaint#applyCommunityComplaintEvents`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts#assertExpansionState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **M-62-1 open:** `recordWildlifeObservation` creates `field.wildlife` unless all values are zero; `wildlifeFieldFactor` switches from 1 to hidden seeded damage on vulnerable days above the economic threshold.
- **M-62-2 / stale status / hidden catalogue closed:** real payback decision + `enforcePayback`, fresh-observation status read, and published control profiles are present in current source.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Stage-weighted damage and repeat scouting/re-installation economics traced but not measured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/wildlife.ts#wildlifeFieldFactor (465-488) and #recordWildlifeObservation (701+). New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
