# Verification - pit-overflow and carcass farmer

## What was verified

- `advanceManureStorageNight` runs on the Night tick from the finance composer, and its fill is the herd-pool delta.
- Overflow is mass-capped, priced once per episode through persisted marks, and noticed; marks are invariant-validated.
- `assertManureStorageState` and `assertManureStorageMassConservation` both run from the invariant hub.
- Disposal compounding is geometric, capped, per-night idempotent, posts through `payOrAccrue`, hits standing, and can seed an enteric outbreak.
- `predationIntroductionMultiplier` counts uncollected carcasses from persisted movements and care tasks and is consumed by the live disease-introduction path.
- Pre-overflow alerts are generated from fill/headroom state and wired into `buildObservation`, with `manage_manure` as the enabling tool.

## What was not verified

- No tests, no check chain, no dispatcher probe, no live model provider. Every claim is source-read only; none is `runtime-probed`.
- Actual numeric overflow-fine values in a played run were not observed; they are read from the constants.
- The paid carcass disposal tool path (which retires dead rows) was not exercised end to end; only the pairing rule in `staleDisposalClock`/`uncollectedCarcassCount` was read.

## Queries used

- `grep advanceManureStorageNight`, `grep assertManureStorageState|assertManureStorageMassConservation`, `grep disposalCompoundCharge|DISPOSAL_COMPOUND_PATHOGEN|disposalCompoundingPreview|DISPOSAL_COMPOUND_CAP_CENTS`, `grep predationIntroductionMultiplier`, `grep manureAlerts|uncollectedCarcassCount`, `grep enableDisposalCompounding`.
- Full reads of `src/farmbench/engine/manure-storage.ts`, slices of `livestock-husbandry.ts` (1490-1838), `predation.ts` (170-214, 990-1099), `manure-invariants.ts` (250-375), `invariants-extra.ts` (1340-1470), `observe-views.ts` (5000-5119), `finance-system.ts` (150-196), `tools/registry/manure-storage.ts` (1-280), `finance/lifecycle-night.ts` (20-47).
- Design docs: `lat.md/environmental-systems.md`, `lat.md/livestock-systems.md`, `lat.md/invariants.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, root `README.md`.

## Evidence summary

| Evidence class | Count of material claims |
| --- | --- |
| source-verified | all stage claims (file:line cited in each stage document) |
| committed-artifact | none used |
| runtime-probed | 0 (not authorized) |
| historical | none used |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
