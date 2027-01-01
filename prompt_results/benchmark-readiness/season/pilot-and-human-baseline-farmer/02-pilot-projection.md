# 2. Pilot projection

## Contract
`pilotAttemptsFromManifests` projects only scored manifests with no provider calls (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `src/farmbench/season/pilot.ts#pilotAttemptsFromManifests` maps manifests to `PilotAttempt`; `costCents` stays `null` unless `priceCentsPerToken` is supplied; capability evidence is optional per run/model.
- Code: no adapter or dispatcher import in `pilot.ts`; no provider calls possible.

## What works
- Projection is pure and deterministic; missing capability evidence yields `null`.

## Gaps
- It projects every manifest, not only scored/rankable ones; `failed` is copied from `excludedFromRanking`, so the evaluation can report failure rates (intended for instability reporting).

## Fix
- None.

