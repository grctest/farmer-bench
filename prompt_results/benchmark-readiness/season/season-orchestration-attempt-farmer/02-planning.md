# 2. Planning

## Contract
`planSeasonAttempts` expands the cross product of model keys, committed seeds and replicates in stable order; `effectiveSeedFor` keeps run 1 on the base seed and gives replicate n `baseSeed:replicate:n`; every model sees the same effective seed set (`lat.md/season-workflows.md#Planning`).

## Evidence
- Code: `src/farmbench/season/manager.ts#planSeasonAttempts` loops `modelKeys → seeds → runNumber` and assigns `runId = seasonId:modelKey:seed:runNumber`.
- Code: `#effectiveSeedFor` returns the base seed for run 1 and `${baseSeed}:replicate:${n}` otherwise.
- Probe: `commitEffective: 446844529c62` (canonical fingerprint of the per-attempt seed set, including replicate seeds).
- Probe: `plan.order` stable across models; `season1.navKeys: ["[\"scripted\",\"alpha\"]","[\"scripted\",\"beta\"]"]`.

## What works
- Attempt order is deterministic and independent of execution completion order (`orchestrateSeason` re-sorts outcomes by `runId`).
- Replicate derivation and effective-seed commitment are live via `src/farmbench/season/cli.ts#runSeasonCli` (`commitEffectiveSeedSet` call at line 223).

## Gaps
- `commitEffectiveSeedSet` does not include the provider in the fingerprint; two providers sharing a model key would produce one seed set (acceptable today because seeds are provider-independent).
- No duplicate model-key guard exists outside `validateModelKeys`; callers that bypass `planSeasonAttempts` can supply duplicate attempts.

## Fix
- None required for the core path; keep planning authoritative by routing all season entry points through `planSeasonAttempts`.

