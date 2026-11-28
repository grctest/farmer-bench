# Verification — colostrum-and-neonatal farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/livestock/livestock.ts`, `tools/registry/foundation.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-ration.ts`, `engine/livestock-breeding.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-health.ts`, `engine/food-safety.ts`, `engine/livestock-sale-gate.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `engine/state/invariants-extra.ts`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **CN-D open:** `colostrumFollowup` mutates colostrum reserve/fed counts and a chain audit only — no `postLedgerEntry`, no cost; `giveColostrum` has no cost field.
- **CN-G open:** no neonatal lens in `V6_PERSONA_LENS_IDS`.
- **CN-A/B/C/E/F closed:** window/reset, state-derived minerals, copper withdrawal, dam-side dystocia and weaned-head accounting all present.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- `realism_v1` individual newborn detail was read, not exercised.
