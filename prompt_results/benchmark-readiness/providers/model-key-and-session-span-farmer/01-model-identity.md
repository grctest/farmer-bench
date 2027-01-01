# Stage 1 — Model identity

## Documented contract

`lat.md/scoring.md#Season orchestration` says `orchestrateSeason` records `AttemptManifest` results with content hashes and that medians aggregate by provider and model key; `lat.md/provenance-integrity.md#Cross-linking` says `AttemptManifest` carries `provider`, `modelKey`, provider/model settings and provenance hashes. `lat.md/persistence-formats.md#Run directories and locks` says every external id is safe-encoded through `safeSegment`.

## What works

- `src/farmbench/season/orchestration.ts#AttemptManifest` includes `provider`, `modelKey`, `seed`, `modelSettings`, `runConfigIdentity`, `score`, `stateHash`, `archiveDigest`, `contentHash`; `src/farmbench/season/orchestration.ts#modelGroupKey` is `JSON.stringify([manifest.provider, manifest.modelKey])`.
- `src/farmbench/persistence/run-directory.ts#runDirectoryPath` encodes all three segments with `safeSegment` (`~` + `encodeURIComponent`) and checks containment under `runs/`; `runResultFilePath` does the same under `results/`.
- `src/farmbench/persistence/run-manager.ts` carries `provider` and `modelKey` in the managed run identity around `createManagedRun`/`inspectRun`.
- Probe (`/tmp/persistence-probe.ts`): identity `{provider:'openrouter', modelKey:'../../escape', runId:'r/1'}` produced path segments `~openrouter`, `~..%2F..%2Fescape`, `~r%2F1`, contained under `runs/`.
- Probe (`/tmp/model-key-probe.ts`): `buildModelCostReports` returned two separate rows for `openrouter`/`shared-model` and `opencode`/`shared-model`.

## Broken or missing

- No defect found in model identity encoding or manifest identity.

## Fix

- None required.
