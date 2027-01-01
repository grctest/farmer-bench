# 4. Pilot invariants

## Contract
Model keys must be handled consistently and capability evidence stays null when unmatched (`lat.md/season-workflows.md#Pilots and human baselines`).

## Evidence
- Code: `evaluatePilot` groups by `attempt.modelKey`; capability evidence is looked up by `runId` then `modelKey` in `pilotAttemptsFromManifests`.
- Code: `batchedItemsRate`/`multiDaySleepRate` are `null` when no evidence exists (filters exclude `null`).
- Probe: `pilot.ranges: [{"m":"alpha","b":null,"s":null},{"m":"beta","b":null,"s":null}]`.

## What works
- Missing evidence stays `null`; no inferred capability rate.

## Gaps
- `evaluatePilot` keys models by `modelKey` only, while season medians key by provider + `modelKey` (`modelGroupKey` in `orchestration.ts`). Two providers serving the same model name would merge in the pilot report but split in the season board.
- Duplicate `PilotAttempt` entries for one seed/runNumber are silently averaged into one group; there is no duplicate guard.

## Fix
- Key `evaluatePilot` groups by provider+modelKey (or carry a `provider` field on `PilotAttempt`), matching `medianNavByModel`; optionally throw on duplicate `(modelKey, seed, runNumber)` rows.

