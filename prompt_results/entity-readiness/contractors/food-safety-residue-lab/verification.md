# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; residue-relevant: `livestock.md`, `livestock-systems.md`, `compliance-trade.md`, `provenance-integrity.md`, `marketing-channels.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/food-safety.ts` (full), `tools/registry/food-safety-residue-lab.ts` (full), `engine/state/invariants.ts#assertFoodSafetyState`, `engine/compliance.ts#recordViolation`, `engine/livestock-sale-gate.ts` (residue aggregation), `engine/market-sale-paths.ts` (lot blocks), `engine/herd-work.ts`/`engine/livestock-husbandry.ts`/`engine/calibrated-livestock.ts` (treatment withdrawal clock origin), `engine/observe.ts` (withdrawal/residue readouts).
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime dispatcher behaviour and RNG (not re-probed).
- Economic viability (no fixed-seed run).
- Exact injectable/feed/milk withdrawal day bands: the treatment authority persists `withdrawalTicks` from husbandry rules and the calibrated antibiotic bands; this audit verified the clock and gates, not the veterinary model (out of scope).

## Notes on prompt premises

- The prompt names `residueTestRequired`/`residueTestOutcome` as if they were the public tools. They are engine authorities; the public tools are `run_residue_test`, `cancel_residue_test` and `clear_honey_residue` (`registry/food-safety-residue-lab.ts`).
- The prompt's H-1 note says withdrawal-backed draws can yield a residue outcome and persisted fine. That is true, but the fine is only posted when cash covers it (LAB-02).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
