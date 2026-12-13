# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; insurance-relevant: `finance.md`, `finance-night.md`, `compliance-trade.md`, `validity-evidence.md`, `events-markets.md`, `weather.md`, `catalog-loaders.md`, `providers.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/insurance-engine.ts` (full), `engine/insurance.ts`, `tools/registry/insurance.ts` (full), `tools/registry/observe.ts` (insurance status), `engine/finance/insurance-night.ts`, `engine/finance/obligations-night.ts` (non-crop premium), `engine/non-crop-insurance.ts` (claim/premium authorities), `engine/state/invariants-insurance.ts`, `engine/calibrated-finance.ts` (RMA deadlines and timeliness), `engine/compliance-system.ts` (coverage-voiding filings), `tools/registry.ts`.
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime dispatcher behaviour and RNG (not re-probed).
- Economic viability (no fixed-seed run).
- Exact behaviour of event eligibility across every catalog event (gate read, event ids checked in source).

## Notes on prompt premises

- "No named adjuster person": outdated - `INSURANCE_ADJUSTER_SERVICE` names Dale Ringwald and `get_insurance_status` exposes it.
- Deadline numbers in the prompt (sales closing 15, acreage 137, premium 200): the coverage-voiding compliance filings use 15/137 (`compliance-system.ts:56-72`), while the RMA policy calendar is 74/196/227/344 (`calibrated-finance.ts:216-225`). Both exist; the prompt mixes them.
- "Appeal deadline anchored on the denial day": outdated - `INSURANCE_APPEAL_POLICY.windowStarts` is `loss_day` (`insurance-engine.ts:170-187`).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
