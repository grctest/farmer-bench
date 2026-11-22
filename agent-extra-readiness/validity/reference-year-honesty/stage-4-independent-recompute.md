# Stage 4 — Independent recompute: are numbers seed-derived?

## Design intent

`lat.md/validity-evidence.md#Baselines` says supplied evidence is "independently recomputed" before it can pass; `lat.md/design-decisions#Determinism first` explains seed-addressed draws; `lat.md/simulation#Determinism` requires bit-identical replay. The prompt asks whether `computeReferenceAttempts` derives numbers from the seed and artifact rather than copying an assertion.

## Live caller chain

`scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59):
`referenceYears()` → `1`; for each `REFERENCE_SEEDS = ['1','2','3']` it calls `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })` and reads `result.score.*`, `result.harvestedCropLots`, `result.finalHash`.

Live callers (traced):
- `scripts/reference-year.ts:10` — generation path.
- `scripts/check-reference-year.ts:8` — evidence path.

No other caller exists. `computeReferenceAttempts` is therefore the single source of recomputed reference numbers, as the prompt requires.

## `--seed 1` probe

```
$ bun ryh-probe-recompute.ts        # imports computeReferenceAttempts directly
{ "years": 1, "attempts": [
  seed 1: completed, 26586000/20951406, -5634594, false, 1,
          c4863520024fc74001b10bc6c636d7b4465858cf53a9be41f1be26de1f659770
  seed 2: completed, 26586000/21485675, -5100325, false, 1, 21bc1ded...
  seed 3: completed, 26586000/21657222, -4928778, false, 1, 31003c48...
] }
EXIT=0
```

All seven fields for all three seeds match the committed artifact exactly, including the seed-1 `finalHash`. The values are not copied from a constant in the check script.

## What works

- Genuine recomputation through the dispatcher execution path; `years` is derived from a helper rather than duplicated, and the seed set is a single exported constant shared with the generator.
- The CLI `run --driver scripted_farm_year --seed 1` independently produced the same terminal NAV (`20951406`) and lot count (`1`).

## What is broken or missing

- `referenceYears()` is a hard-coded `async () => 1`; days, ruleset and `allFields` are likewise hard-coded inside `computeReferenceAttempts`, so a probe cannot independently vary them to test metamorphic properties (e.g., "2 years" or "standard vs realism").
- Because the recomputation *is* the generator (`reference-year.ts` and `check-reference-year.ts` call the same function), a bug in `computeReferenceAttempts` would be reproduced on both sides of the comparison and pass silently. The check verifies artifact-vs-driver drift, not driver-vs-truth.

## How to fix

- Parameterize `computeReferenceAttempts({ seeds, years, days, rulesetId, allFields })`, defaulting to the committed values, so checks can assert against an explicit contract.
- Add a metamorphic/independent oracle test (e.g., golden `finalHash` pinned in `tests/golden/**`) so a change in the recomputation function itself fails loudly.
