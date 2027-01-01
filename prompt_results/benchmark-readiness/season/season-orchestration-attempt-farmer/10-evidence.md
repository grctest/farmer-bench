# 10. Evidence

## Contract
A fixed-seed scripted season must produce observable manifest and resume evidence that the path works (`lat.md/scoring.md#Season orchestration`).

## Evidence (fixed-seed ScriptedProvider, 2 models × 1 seed × 1 replicate, `preflight: false`, `maxRoundsPerPhase: 1`)
```
plan.order: ["audit-season:alpha:s1:1","audit-season:beta:s1:1"]
season1.manifests: 2
season1.effectiveParallel: 2
season1.contentHash: ["84ad7fdfb7be","005d3903f35e"]
season1.navKeys: ["[\"scripted\",\"alpha\"]","[\"scripted\",\"beta\"]"]
season1.progress: ["started","started","completed","completed"]
season1.manifestPath: .../seasons/~audit-season/manifest.json
resume.invocations: 0
resume.manifests: 2
resume.changedDays: threw: Cannot resume season with a changed horizonDays: ...
manifest.sealStatus: sealed
manifest.seal: 9891d3d5eb38
readPublication: ok
progress.malformed: threw: Invalid season progress JSON at line 1
close.unreplaced: threw: Harness failure ... requires a started or finished same-seed replacement.
replace.count: 3
replace.sameSeed: true
close.replaced: 1
```

## What works
- The seeded scripted season is reproducible, sealed, resumable without re-running terminal attempts, and rejects changed run-config identity.

## Gaps
- None on this path; gaps are the journal write advisory behaviour, unverified tool read and dormant content seal recorded in `findings-and-fixes.md`.

## Fix
- None for the evidence path.

