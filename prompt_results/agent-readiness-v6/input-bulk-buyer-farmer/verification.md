# Verification — input bulk-buyer farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/machinery-labor.md`, `events-markets.md`, `finance.md`, `information-programs.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry/machinery-logistics.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/fuel-pricing.ts`, `engine/machinery.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/info-network.ts`, `engine/systems.ts`, `engine/finance/obligations-night.ts`, `engine/finance.ts`, `engine/credit.ts`, `engine/scheduler/capacity.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `catalog/data/products/manifest.json`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **IB-01 open:** `catalogSystemOptions` early-returns for non-`realism_v1` rulesets (line 87).
- **IB-02 open:** no inventory-carry Night pass in `finance-system.ts`; only terminal haircuts in `scoring.ts`.
- **IB-03 open:** `chemical_dealer`/`fuel_terminal` `bulk_discounts: []` in the manifest.
- **IB-04 open:** both `macroAdjustedUnitPriceCents` callers pass three arguments; the 4th `energyMovePct` defaults to 0.
- **IB-05 open:** `PAYABLE_SCHEDULED_KINDS` excludes `input_delivery`.
- **IB-06 open:** no purchase-timing lens in `V6_PERSONA_LENS_IDS`.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- The `v6-fuel-tier-bulk-discount-farmer` lens covers tiering but was not measured for this persona's timing edge.
