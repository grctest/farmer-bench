# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; analyst-relevant: `information-programs.md`, `events-markets.md`, `marketing-channels.md`, `providers.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/info-network.ts` (advice source table and observation), `engine/market-advice.ts` (full), `tools/registry/info-advice.ts#get_advice`, `tools/registry/markets-tool-sell-spot.ts` (advice consumption), `engine/finance-system.ts` (Night delivery), `engine/reputation.ts` (bands).
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime draws, Night delivery and sale settlement (not re-probed).
- Economic value of the advice (no fixed-seed run).

## Notes on prompt premises

- The prompt's source figures match the current table: 0.60 accuracy, 0.10 bias, 50,000c fee, 1-day lag, 0.25 owner-hours, no seller conflict (`info-network.ts:116-124`).
- The prompt's remaining MA-01 caveat is confirmed: basis/HTA/options/supply-shock/buyer-reputation signals do not change settlement (only `price` does, capped at 1%).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
