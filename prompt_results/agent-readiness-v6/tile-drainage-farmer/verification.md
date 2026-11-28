# Verification — tile-drainage-farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/land-water.md`, `crops.md`, `weather.md`, `finance.md`, `scoring.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `environmental-systems.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/field-work.ts`, `tools/registry/infrastructure.ts`, `tools/registry/water-operations.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`, `engine/water-operations.ts`, `engine/agronomy.ts`, `engine/soil.ts`, `engine/work-windows.ts`, `engine/infrastructure-assets.ts`, `engine/automation.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **M-63-1 open:** blowout repair order created with `operation: 'construct'`, `effectData.kind: 'repair_tile'`, no machineId; no `repair_tile` activation alias in `registry-work-order-activation.ts`.
- **M-63-2 open:** `V6_PERSONA_LENS_IDS` has no drainage lens; only `v6-fuel-tier-bulk-discount-farmer` touches bulk inputs, not drainage workability.
- **L-63-1 resolved:** drainage fields populated in `observe-views.ts#projectFieldBlocks`.
- **TD-01/TD-03 closed:** design bounds validation and Night automation caller present.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Whether any non-catalog registration binds the auto repair order was not exhaustively enumerated.
