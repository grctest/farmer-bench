# 1. Pilot size

## Contract
`PILOT_OFFICIAL_N` is 5 (odd) and enforced; a sub-N season warns while still running (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N: 5 = MIN_RANKED_ATTEMPTS` (compile-time tie), `PILOT_AGGREGATION_POLICY = 'median-of-N'`.
- Code: `src/farmbench/season/manager.ts#resolveSeasonRunCount` writes the below-N warning and still returns `runCount`.
- Probe: `pilot.N: 5`, `pilot.policy: median-of-N`.
- Probe: `pilot.subN.stable: false`.

## What works
- N is odd and pinned to the publication minimum; a sub-N season runs with a warning.

## Gaps
- The warning does not alter the exit code or the report's validity verdict (by design).
- `evaluatePilot` marks instability for fewer than 5 *attempts per model*, which also flags a legitimately small single-model pilot; intended.

## Fix
- None.

