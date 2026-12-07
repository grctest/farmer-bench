# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No harness run, no `bun test`, no live model provider and no lat CLI (not installed). Runtime
  behaviour is **not re-probed**; every claim below is **source-verified** by reading current source.

## What was verified

- `claim_prevented_planting` handler validation and scheduling:
  `src/farmbench/tools/registry/insurance.ts:596-748`.
- Claim identity, paid marker and settlement/dedupe:
  `src/farmbench/engine/insurance-engine.ts:398-550`.
- Night caller for prevented-planting settlement:
  `src/farmbench/engine/finance/lending-night.ts:126`.
- RMA profile, deadlines, timeliness and helpers:
  `src/farmbench/engine/calibrated-finance.ts:134-276`.
- Premium split and billing: `src/farmbench/engine/insurance.ts:22`,
  `src/farmbench/engine/insurance-engine.ts:358`,
  `src/farmbench/engine/finance/insurance-night.ts:56-128`.
- Absence of callers for `aphYieldFromHistory` and `insurancePremium` (exports only).

## What could not be verified

- End-to-end dispatcher behaviour on seed 1 (no probe authorized): whether a real event is active
  on the same day as a filed acreage report, and the actual cash amount.
- Whether `get_insurance_status` surfaces every field named in stage 1 (the observation builder was
  read only where cited).

## Queries used

- `grep` over `src/farmbench` for `settleDuePreventedPlanting`, `aphYieldFromHistory`,
  `preventedPlantingClaimKey`, `insurancePremium`, `RMA_CROP_PROFILES`.
- Direct reads of the files cited in each stage document.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
