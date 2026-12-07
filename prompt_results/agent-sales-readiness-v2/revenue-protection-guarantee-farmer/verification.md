# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No harness run, no `bun test`, no live model provider and no lat CLI. Runtime behaviour is
  **not re-probed**; every claim is **source-verified** from current source.

## What was verified

- RMA profile, premium, harvest price, timeliness: `src/farmbench/engine/calibrated-finance.ts:134-276`.
- Enrollment authority and ignored caller args: `src/farmbench/tools/registry/insurance.ts:233-328`.
- Indemnity maths: `src/farmbench/engine/insurance-engine.ts:245-292`.
- Loss report, timeliness, readiness: `src/farmbench/engine/insurance-engine.ts:799-894`.
- Day-365 settlement, fraud checks and posting: `src/farmbench/engine/finance/insurance-night.ts:131-377`.
- Absence of callers for `aphYieldFromHistory` and `insurancePremium`.

## What could not be verified

- The actual seed-1 dispatcher result (no probe authorized): realized yields, whether a claim is
  reported in a real run, and the cash amount.
- Whether the status tool exposes every field named in stage 1; only the observation builder was
  read where cited.

## Queries used

- `grep` over `src/farmbench` for `RMA_CROP_PROFILES`, `rmaClaimTimeliness`,
  `rmaHarvestPriceCentsPerBu`, `aphYieldFromHistory`, `insurancePremium`.
- Direct reads of the cited files and the listed lat.md sections.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
