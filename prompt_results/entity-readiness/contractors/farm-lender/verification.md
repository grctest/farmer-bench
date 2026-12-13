# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the lender-relevant ones: `finance.md`, `finance-night.md`, `enterprise-economics.md`, `catalog.md`, `catalog-loaders.md`, `compliance-trade.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `providers.md`).
- Source read: `engine/lender.ts`, `engine/credit.ts`, `tools/registry/finance-credit.ts`, the lender/credit sections of `tools/registry/finance.ts`, `engine/finance/lending-night.ts`, `engine/finance.ts#settleDueCreditDisbursements`, `engine/consultation.ts#resolveProjectionArtifact`, `engine/observe.ts#lenderObservation`, `engine/scoring.ts` liability reads, `engine/state/invariants.ts`, `tools/registry.ts`, `runner/dispatcher.ts` context wiring, `catalog/finance.ts`, `catalog/data/realism/lenders.json`.
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed**; no runtime claim is made.

## Evidence classes used

- source-verified: 100% of the material claims in this audit.
- committed-artifact / runtime-probed / historical: only the prompt premise and prior reports, which were not used to establish current status.

## What was not verified

- Runtime dispatcher behaviour, RNG, and terminal state over 365 days (not re-probed).
- Economic viability of the credit relationship (no run).
- Exhaustive per-outlet sale-gate behaviour (call sites enumerated, not exercised).

## Environment

- The workspace was readable throughout; no EIO retry or skipped path occurred.
