# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; dealer-relevant: `information-programs.md`, `machinery-labor.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `providers.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`.
- Source read: `engine/info-network.ts` (advice sources), `tools/registry/info-advice.ts#get_advice`, `engine/equipment-advice.ts`, `engine/quote.ts`, `engine/machinery.ts` (lead times, repair quote, auction economics, factory options), `tools/registry/machinery.ts` (buy/configure/financing), `tools/registry/machinery-auction.ts`, `engine/machinery-system.ts#applyDeliveryNotices`, `engine/scheduler/machine-capability.ts`, `catalog/data/equipment.json`, `catalog/data/finance/finance.json`.
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime dispatcher behaviour, RNG draws and delivery ticks (not re-probed).
- Economic viability (no fixed-seed run).

## Notes on prompt premises

- The prompt's caveat says M-1 (no live caller of `equipmentDealerQuote`) remains Medium. In current source it has four callers (`registry/machinery.ts:924`, `registry/machinery-auction.ts:38,135,359`), though not as a standalone purchase quote (EQD-01).
- Lead times are catalog per-machine values, and dealer financing is rating-priced with a 1,095-day term; the prompt's 7/14/21/28/35/42 tiers and 800 bps/365 days do not match (EQD-02).
- The prompt's claim that the seller conflict biases toward what the dealer sells is source-verified: bias reduces quality and raises the chance of recommending a new unit (`equipment-advice.ts:52-66`).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
