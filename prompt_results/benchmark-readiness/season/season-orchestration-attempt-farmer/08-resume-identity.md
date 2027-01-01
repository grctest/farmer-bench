# 8. Resume identity

## Contract
`readResumableManifests` re-derives `contentHash` and rejects foreign, invalid or unsealed records; resume refuses a changed horizon, difficulty, observability, perturbation, session span, or rules/catalog/scoring hash (`lat.md/season-workflows.md#Progress and resume`).

## Evidence
- Code: `src/farmbench/season/progress.ts#readResumableManifests` requires `manifest.runId === event.runId`, `manifest.seasonId === seasonId`, a non-empty `contentHash`, and `attemptContentHash(manifest) === contentHash`; `requireSealed` additionally requires an existing archive path.
- Code: `orchestration.ts` iterates `RUN_CONFIG_IDENTITY_FIELDS` and compares the resumed manifest identity to the requested identity; `sessionSpanDays` is compared separately.
- Probe: `resume.invocations: 0`; `resume.manifests: 2`.
- Probe: `resume.changedDays: threw: Cannot resume season with a changed horizonDays: audit-season:alpha:s1:1 ran wit...`.

## What works
- Finished attempts are reused without re-execution.
- Run-config identity mismatches fail closed with a precise message.

## Gaps
- `resume: true` without a `dataDir` silently starts a fresh season (`options.resume === true && options.dataDir !== undefined`); an operator typo on the data directory reruns everything with no error.
- `readResumableManifests` accepts the last terminal event for a run id without rejecting a contradictory second terminal event for the same run.

## Fix
- Reject `resume === true` when `dataDir` is undefined in `orchestrateSeason`.
- Track seen terminal run ids in `readResumableManifests` and throw on a conflicting duplicate terminal record.

