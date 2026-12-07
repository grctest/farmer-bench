# Verification: frozen-ground-variance farmer

## Fixed setup

Seed 42, current ruleset (`realism_v1`), "standard diversified farm", 365 days. **Runtime: not re-probed.** No model provider, dispatcher probe or `lat` CLI was run.

## What was verified

- A caller `emergency_dnr_variance` is echoed as ignored (`manure.ts:470-476`) and only `manureVarianceActive(state, yearIndex)` is passed to the winter assessment (`477-488`).
- `manureVarianceActive` matches only a persisted `emergency_dnr_variance` for the crop year (`manure-application.ts:183-193`).
- No writer of `manureVariances` exists (`grep` finds only reads).
- Setback and incorporation breaches cut efficacy (`manure.ts:583-604`; `manure-application.ts:646-740`).
- Soil nutrients are credited from `scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`manure.ts:641`, `695-703`), and the record is invariant-checked (`invariants.ts:569-572`).

## What was not verified

- No live spread was executed, so the exact efficacy product for a specific weather day is not measured; it follows from the multiplicative factors in source.
- Whether `snow_cover_cm`/`ground_frozen` were intended to be authoritative is a documentation question; the code both advertises and discards them.

## Queries used

- `grep "manureWinterSpreadAssessment|manureVarianceActive|manureSetbackCheck|manureIncorporationTiming" src/farmbench`.
- `grep "manureVariances" src/farmbench`.
- `grep "snowCoverCm|groundFrozen|animalUnitCapacity" src/farmbench/tools/registry/manure.ts`.
- `grep "manureApplicationRecords|manureVariances|vaccinations" src/farmbench/engine/state`.

## Evidence summary

| Claim | Class |
|---|---|
| Caller variance cannot lift the winter ban | source-verified |
| State variance exemption is unreachable (no writer) | source-verified |
| Setback and incorporation cut efficacy | source-verified |
| Omitted incorporation hours default to on-time | source-verified |
| Credited nutrients are efficacy-scaled | source-verified |
