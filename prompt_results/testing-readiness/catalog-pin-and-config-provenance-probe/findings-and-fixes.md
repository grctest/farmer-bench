# Findings and fixes

Re-derived and runtime-probed on 2026-12-29 for `prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`.

## Ranked findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | `src/farmbench/runner/results.ts#NavBreakdownSchema` omits `fieldTileNavCents` and `npcCapacityAdjustmentCents`, so `createRunResultRecord` rejects a live `scoreFarmRun` breakdown (`/score/opening must NOT have additional properties`). This blocks real score-card creation and therefore the publication path. | Add `fieldTileNavCents: Type.Optional(MoneySchema)` and `npcCapacityAdjustmentCents: Type.Optional(MoneySchema)` to `NavBreakdownSchema` (after line 116) so it matches `NavBreakdown` in `src/farmbench/engine/scoring.ts`. Add a regression test that calls `createRunResultRecord` with `scoreFarmRun(run.state, run.state, 'completed')`. |
| F-02 | Medium | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (lines 147–149) accepts a tampered `observabilityLevel` when the state has no non-enumerable provenance seam: the condition is `manifest.observabilityLevel === provenance.observabilityLevel \|\| !stateHasSeam`. Probe: tampering a manifest from `full` to `noisy` still verified `true`. | Remove the `\|\| !stateHasSeam` escape and compare the manifest label with `runProvenanceFromState(state)` unconditionally (`runProvenanceFromState` already falls back to `state.runConfig`). Add a negative test that rewrites `manifest.json` and expects `false`. Drop the now-unused `hasRunProvenanceSeam` import if no other caller needs it. |
| F-03 | Medium | `src/farmbench/engine/facade.ts#createRun` (line 147, returned at line 226) trusts a caller-supplied `catalog.hash`; it does not recompute `hashCatalogBundle(catalog)`. Probe: a deep-cloned catalog with a changed crop value and forged `hash: 'f'.repeat(64)` created a run pinning the forged hash. `restoreRun` (line 264) has the same trust boundary. | In `createRun` and `restoreRun`, verify `catalog.hash === hashCatalogBundle(catalog)` before recording or comparing the pin; throw a typed `TypeError` on mismatch. Import `hashCatalogBundle` from `../catalog/loader.ts`. Add a positive test for a real loader bundle and a negative test for a forged hash. |
| F-04 | Low | `src/farmbench/validity/bundles.ts#detectAdapterDrift` (line 89) omits `difficulty`, `observability`, `perturbation`, `stance` and `inspectionProbability`. Probe: `requiresNewEntry` was `false` for those changes. The board builder still catches them, but the disclosure/adapter check does not. `src/farmbench/runner/results.ts#adapterConfigDigest` also omits them. | Extend `AdapterDrift` and `detectAdapterDrift` with those five comparisons and include them in `requiresNewEntry`; add them to `adapterConfigDigest` or replace both helpers with `rankabilityConfigurationKey` to keep one source of truth. Update adapter-drift tests. |
| F-05 | Low | `src/farmbench/persistence/run-manifest.ts#RunManifest` (line 28) carries only `rulesetId`, `difficulty`, `observabilityLevel` and `perturbationProfile`. `spatialCellM`, `livestockDetail`, `stance` and `inspectionProbability` are not manifest fields; comparability depends on `stateHash` and result provenance. | Either add optional `spatialCellM`, `livestockDetail`, `stance` and `inspectionProbability` to `RunManifest` and verify them in `verifyRunManifest`, or document explicitly in `lat.md/provenance-integrity.md` and `lat.md/runner-internals.md` that manifests bind those fields only through `stateHash` and result provenance. |
| F-06 | Low | `src/farmbench/validity/bundles.ts#compareRunArchives` (line 29) has no production caller in `src/` or `scripts/` (only its own declaration and tests). | Wire it into archive verification/comparison (for example `runVerifyRun` or the archive command) and expose an archive-diff result, or mark it test-only and remove it from the public surface so the cited validity path is not dead code. |
| F-07 | Low | `src/farmbench/runner/dispatcher.ts#assertCatalogHashMatches` (line 408) returns when `recorded === undefined`, so a legacy or malformed run without a persisted catalog hash would open against any loaded catalog. | Fail closed when the recorded pin is absent (`throw new TypeError('run is missing its catalog hash pin')`), or add an explicit legacy migration that records a verified pin. Add a negative test for a run with no `catalogHash`. |

## Regression coverage to add

- Positive: matching catalog resumes and replays to the same state; real `createRun` pin accepts restore/session/replay.
- Negative: changed catalog rejects `restoreRun`, `createSession`, `verifyRunManifest`, and `runReplayResume`; forged catalog hash rejects `createRun`; tampered manifest label rejects `verifyRunManifest`; mixed config rejects `buildLeaderboard`.
- Publish-path: `createRunResultRecord` accepts the real `scoreFarmRun` breakdown with tile/capacity fields present.

## Notes

- The core comparability outcome is clean: no silently repinned run was observed, and two differently configured runs cannot share a ranked board.
- `F-01` is an unrelated current-tree publication blocker found while exercising the `buildLeaderboard` path; it is recorded here because it blocks constructing real scored result cards from `scoreFarmRun`.
- No regression fixture, golden file, guard, catalog, or `lat.md` document was changed during this audit.

