# Verification — beneficial-insects-farmer

Current-source snapshot produced without executing the benchmark. All citations were re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/precision-agronomy.md`, `crops.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/field-work.ts`, `tools/registry/greenhouse.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/beneficials.ts`, `engine/agronomy.ts`, `engine/pests.ts`, `engine/greenhouse-climate.ts`, `engine/labor-system.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/application-constraints.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/scoring.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run. Dispatcher success is never inferred from source.

## Re-verification results

- **M-61-1 open:** `fieldPestSuppression` signature has no `activePestIds` parameter and calls `cropRelevantBeneficialSuppression(field, cropId, effectiveClock)`; the helper's 4th parameter has no production caller.
- **L-61-2 open:** `releaseGreenhouseBeneficials` increments a bare capped integer; `advanceGreenhouseNight` does not reset or date it.
- **H-61-1 / M-61-2 / M-61-3 closed:** crop-relevant suppression, observation profile discovery and active-before-cap pruning are present in current source.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Spray-interplay avoided costs (REI/drift/resistance/coverage/fuel) traced in code but not measured for this persona.
