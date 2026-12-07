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
