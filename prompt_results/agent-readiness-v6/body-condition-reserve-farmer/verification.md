# Verification — body-condition and reserve farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md`, `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/livestock/livestock.ts`, `tools/registry/animal-care.ts`, `tools/registry/foundation.ts`, `tools/registry-work-order-forage.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/livestock-depth.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-tick.ts`, `engine/livestock.ts`, `engine/systems.ts`, `engine/forage.ts`, `engine/livestock-nutrition.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `engine/state/invariants-extra.ts`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`, `engine/run-config.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **BC-02 open:** `herdStatus` in `foundation.ts` has no hunger/thirst tier or affected-head fields; only realism detail computes per-head shares.
- **BC-03 open:** `auctionBookValueCentsPerHead` uses weight and genetics only.
- **BC-04 open:** no condition lens in `V6_PERSONA_LENS_IDS`.
- **BC-01 closed:** no `feed_livestock` tool references in current source.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- `realism_v1` cohort/individual detail was read, not exercised.
