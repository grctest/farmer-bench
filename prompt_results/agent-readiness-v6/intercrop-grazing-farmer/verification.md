# Verification — intercrop-grazing-farmer

Current-source snapshot produced without executing the benchmark. All citations were re-checked against the current tree after the prior deliverable; findings were re-derived source-first before consulting prior reports.

## Design / implementation-map documents read

`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `navigation.md`, `crops.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `finance.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `scheduler.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/intercropping.ts`, `tools/registry-work-orders.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/intercropping.ts`, `engine/grazing.ts`, `engine/housing-grazing.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick.ts`, `engine/agronomy.ts`, `engine/soil.ts`, `engine/nutrient-recommendations.ts`, `engine/crop-nutrients.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/opening-scenarios.ts`, `core/calendar.ts`, `core/rng.ts`.

## Evidence classes used

**source-verified** for registry, schema, dispatcher, handler, engine, Night/settlement and invariant rows; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run. Dispatcher success is never inferred from source reading; stage verdicts describe wiring and state effects only.

## Re-verification results

- **C-60-1 open:** `terminate_intercrop` still gates on a bound `terminate_cover` work order; `COVER_TERMINATION_CROP_IDS = ['cover_mix','alfalfa']`; companion fields have no eligible `cropStand`.
- **M-60-2 open:** `intercropping.ts` lines 233-237 still pass `rainMm: 0, nitrogenKgHa: 0` to `restPaddockGrowth`.
- **L-60-3 open:** `manureHandlingEconomics` has no caller outside its definition.
- **L-60-4 open:** companion termination banks `profile.nitrogenCreditKgHa` directly; `cerealRyeImmobilizationPenaltyLbAc` is not called from `intercropping.ts`.
- **M-60-1 resolved at observation layer, residual L-60-1r:** `observe-alerts.ts#fieldDecisionProjection` now emits a cover-ready alert naming `terminate_intercrop`; `get_intercrop_status` still count-only.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Whether a `terminate_cover` order can be bound for a companion field through any registration other than `createTerminateWorkOrder` was not exhaustively enumerated.
- Zoned-field termination and spray interactions were read, not exercised.
