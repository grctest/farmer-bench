# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no bash/test runner used in this audit).

## What was verified

- Every source file cited by the prompt exists at the stated path:
  `manure-storage.ts`, `state/invariants-extra.ts`, `livestock-husbandry.ts`,
  `predation.ts`, `observe.ts`.
- Named symbols exist: `registerManureFacility`, `dailyManureKg`,
  `advanceManureStorageNight`, `haulManure`, `assertManureStorageState`,
  `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN`,
  `predationIntroductionMultiplier`, `buildObservation`.
- Night wiring: `advanceManureStorageNight` from `finance-system.ts:198`;
  `advanceDisposalCompounding` from `finance/lifecycle-night.ts:51`.
- Mass conservation is enforced by
  `assertManureStorageMassConservation` (`state/manure-invariants.ts:322`)
  called from `state/invariants.ts:188`.
- Overflow is preceded by alerts (`manureAlerts`, `daysToFull`).
- Predation multiplier is consumed in `livestock-tick.ts:1118`.

## What was not verified

- No runtime execution of a full 365-day run, no bun test, no check chain, no
  model provider, no lat CLI (all excluded by the brief or unavailable).
- Exact cash effect of a real carcass-left run: source arithmetic only.
- Behavioral tests for F1/F2/F3 were not run.

## rg / grep queries used

- `registerManureFacility|dailyManureKg|advanceManureStorageNight|haulManure`
- `advanceDisposalCompounding|predationIntroductionMultiplier`
- `MANURE_OVERFLOW|manureOverflow|overflow` (src/farmbench)
- `assertManureStorageState`, `assertManureStorageMassConservation`
- `manureAlerts` (callers)
- `lastSplitTick`-style dead-writer check pattern (see other prompts)

## Evidence summary

All findings are `source-verified` by file:line reads. No `runtime-probed` or
`committed-artifact` claims are made. Impossibilities proved here are arithmetic
on the persisted settlement key, not dispatcher outcomes.

## Documentation

`lat.md/` was not modified: this task writes audit output only and the brief
forbids changing docs/source. `lat check` is not runnable in this environment
(lat CLI not installed).

## Enhancement pass

- Re-verified F1: `advanceDisposalCompounding` (`livestock-husbandry.ts:1675-1795`)
  still skips at `:1702` once every death key is in the persisted set, and keys
  are added at `:1766`; `disposalCompoundCharge` (`:1645-1662`) still prices
  geometric growth (1,500c x 1.5^late, cap 30,000c).
- Re-verified F2: `advanceManureStorageNight` is now `manure-storage.ts:558-700`;
  marks post at `:590-616` and clear at `:617-622`. The code behaviour is
  unchanged, but prompt 25 §3.2 asks for an overflow charge "exactly once per
  trigger, not indefinitely", so the finding is Medium -> Low rather than a
  confirmed Medium defect.
- Re-verified F3: `assertManureStorageState` (`invariants-extra.ts:1139-1238`)
  still does not validate `manureOverflowMarks` (`manure-storage.ts:56`).
- Corrected a stage claim: `stage-carcass-compounding.md` said notices re-post
  each day; the `:1702` guard returns before the `:1776` notice block, so they
  do not.
- Not verified: no runtime execution of a 365-day run, no dispatcher probe, no
  bun test, model provider or lat CLI; F1/F2/F3 behavioural tests were not run.
- Queries used: `advanceDisposalCompounding|disposalCompoundedMovementIds|disposalCompoundCharge`,
  `advanceManureStorageNight|manureOverflowMarks|overflowFineCents`,
  `assertManureStorageState|assertManureStorageMassConservation`,
  `DISPOSAL_COMPOUND_*`.
- Evidence classes: all enhancement claims `source-verified`; no runtime or
  committed-artifact claims.
- Counts: 2 confirmed / 1 corrected / 0 invalidated / 0 new.
