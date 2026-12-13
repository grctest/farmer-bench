# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; weather-relevant: `information-programs.md`, `weather.md`, `precision-agronomy.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/info-network.ts` (source table), `engine/info-subscriptions.ts`, `tools/registry/info-advice.ts` (weather grounding and multiplier chain), `tools/registry-work-orders.ts` (frost/storm/heat gates), `engine/weather.ts` (`dailyWeather`, `frostHarvestGate`), `engine/water-operations.ts#frostHarvestGateForField`, `engine/finance-system.ts` (advice delivery).
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime forecast draws, delivery and work-order refusals (not re-probed).
- Economic value of the paid service versus the free alternatives (no fixed-seed run).

## Notes on prompt premises

- The prompt's source figures match: 0.82 / 0.01 / 2,000c / 0-day lag / 0 owner-hours (`info-network.ts:126-134`).
- The prompt's caveat that storm remains ungated is outdated: a delivered storm signal gates work when referenced (`registry-work-orders.ts:603-650`). Heat remains advisory (PW-01).
- The prompt calls 2,000c a subscription; it is a per-read fee (PW-02).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
