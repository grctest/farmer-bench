# Verification — seed-supply and refuge farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `finance.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/systems.ts`, `engine/specialty-contracts.ts`, `catalog/seed-populations.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts`, `engine/scheduler/index.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `engine/scoring.ts`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **M-64-1 open:** `catalogSystemOptions` early-returns for non-`realism_v1` rulesets (line 87).
- **M-64-2 open:** no `refuge` string in any `SPECIALTY_PROGRAMME_TERMS.documents` list; `programmeRequiresRefuge` tests `/refuge/i`.
- **M-64-3 open:** notice at line 899 still claims a planting-side block; no refuge check in planting registration.
- **L-64-4 open:** no seed-supply lens in `V6_PERSONA_LENS_IDS`.
- **SS-01/SS-04 closed:** planting seed gate and no caller stock override confirmed present.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Whether any non-catalog registration performs a refuge check was not exhaustively enumerated.
