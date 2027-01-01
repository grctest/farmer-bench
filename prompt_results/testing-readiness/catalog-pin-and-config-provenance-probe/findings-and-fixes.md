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

## Implementation status

All findings were implemented against the current tree and verified with targeted tests on 2026-12-30. No guards, thresholds, schemas or invariants were weakened.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/runner/results.ts#NavBreakdownSchema` now declares optional `fieldTileNavCents` and `npcCapacityAdjustmentCents` | `tests/unit/runner/results.test.ts` — "accepts a live scoreFarmRun breakdown with tile and capacity fields" (1 pass) | Live `scoreFarmRun` breakdowns now build schema-valid result records (previously rejected with `/score/opening must NOT have additional properties`). |
| F-02 | Medium | Implemented and verified | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` compares the manifest labels against `runProvenanceFromState(state)` unconditionally; the `!stateHasSeam` escape and `hasRunProvenanceSeam` import are gone | `tests/unit/persistence/run-manifest.test.ts` — "rejects a tampered observability label without a provenance seam" (1 pass); manifest suite 4 pass | Tampered manifest labels now fail verification even when the state carries no non-enumerable provenance seam. |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/facade.ts#assertCatalogHashIntegrity` (called by `createRun` and `restoreRun`) recomputes `hashCatalogBundle(catalog)` and throws `TypeError` on a forged `hash` | `tests/unit/runner/catalog-pin-resume.test.ts` — "rejects a caller-supplied catalog with a forged hash" (1 pass); suite 4 pass | Caller-supplied bundles whose declared hash does not match their contents are refused before entering a run; previously the forged pin was accepted. |
| F-04 | Low | Implemented and verified | `src/farmbench/validity/bundles.ts#AdapterDrift` / `detectAdapterDrift` add `rulesetChanged`, `detailChanged`, `cellChanged`, `difficultyChanged`, `observabilityChanged`, `perturbationChanged`, `stanceChanged`, `inspectionProbabilityChanged`; `src/farmbench/runner/results.ts#adapterConfigDigest` includes the same five fairness knobs | `tests/unit/validity/scoring-validity.test.ts` — "archive comparison, adapter drift, retention and errata corrections are auditable" (1 pass, suite 13 pass) | Adapter drift and the adapter config digest now refuse mixed fidelity/fairness configurations, matching `buildLeaderboard`. |
| F-05 | Low | Implemented and verified | `src/farmbench/persistence/run-manifest.ts#RunManifest` / `isRunManifest` / `writeRunManifest` / `verifyRunManifest` now carry and verify optional `spatialCellM`, `livestockDetail`, `stance`, `inspectionProbability`; `lat.md/persistence.md` updated | `tests/unit/persistence/run-manifest.test.ts` — "records and verifies run-config fidelity and stance fields" (1 pass) | Manifests bind cell size, livestock detail, stance and inspection probability directly; tampering `spatialCellM` now fails verification. |
| F-06 | Low | Implemented and verified | `src/farmbench/cli/commands/compare-archives.ts#runCompareArchivesCommand` wires `compareRunArchives` into the CLI (registered in `src/farmbench/cli.ts`); `lat.md/cli-and-operations.md` updated | `tests/unit/cli.test.ts` — "archives and verifies a scored run using its stored run ID" (1 pass; `compare-archives` returns `compare_archives` with `identical: true` and rejects missing args) | `compareRunArchives` is no longer dead code; operators can diff two verified bundles via `farmbench compare-archives`. |
| F-07 | Low | Implemented and verified | `src/farmbench/runner/dispatcher.ts#assertCatalogHashMatches` throws `TypeError('run is missing its catalog hash pin')` when the pin is absent | `tests/unit/runner/catalog-pin-resume.test.ts` — "a run without a catalog hash pin fails closed on resume" (1 pass) | An unpinned legacy/malformed run can no longer open against an arbitrary loaded catalog. |

### Verification

- Targeted tests: `tests/unit/runner/catalog-pin-resume.test.ts` (4 pass), `tests/unit/persistence/run-manifest.test.ts` (4 pass), `tests/unit/runner/results.test.ts -t "live scoreFarmRun"` (1 pass), `tests/unit/validity/scoring-validity.test.ts` (13 pass), `tests/unit/cli.test.ts -t "archives and verifies"` (1 pass).
- `bunx biome check` on all touched source/test files: 0 errors, 2 pre-existing shadowing warnings.
- `bun run lat check`: no errors in any file touched by this work (the repo-wide run reports pre-existing errors in unrelated lat sections/tests).
- No golden/reference artifacts were regenerated; the NavBreakdownSchema fix is additive optional fields and does not change existing scoring output or hashes.


## Implementation status

Verified against the current tree on 2026-12-30. All seven findings are implemented and covered by passing regression tests.

| Id | Severity | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/runner/results.ts#NavBreakdownSchema` adds optional `fieldTileNavCents` and `npcCapacityAdjustmentCents` | `tests/unit/runner/results.test.ts` — "accepts a live scoreFarmRun breakdown with tile and capacity fields" (pass, 1.78s) |
| F-02 | Medium | Implemented and verified | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` compares `observabilityLevel` unconditionally against `runProvenanceFromState(state)`; `stateHasSeam` escape removed | `tests/unit/persistence/run-manifest.test.ts` — "rejects a tampered observability label without a provenance seam" (pass) |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/facade.ts#assertCatalogHashIntegrity` recomputes `hashCatalogBundle(catalog)` in both `createRun` and `restoreRun`, throwing `TypeError` on forged hash | `tests/unit/runner/catalog-pin-resume.test.ts` — "rejects a caller-supplied catalog with a forged hash" (pass) |
| F-04 | Low | Implemented and verified | `src/farmbench/validity/bundles.ts#detectAdapterDrift` adds `difficultyChanged`, `observabilityChanged`, `perturbationChanged`, `stanceChanged`, `inspectionProbabilityChanged` and includes them in `requiresNewEntry`; `src/farmbench/runner/results.ts#adapterConfigDigest` includes the same five fields | `tests/unit/validity/scoring-validity.test.ts` — "archive comparison, adapter drift, retention and errata corrections are auditable" (pass) |
| F-05 | Low | Implemented and verified | `src/farmbench/persistence/run-manifest.ts#RunManifest` adds optional `spatialCellM`, `livestockDetail`, `stance`, `inspectionProbability`; `writeRunManifest` emits them and `verifyRunManifest` validates them | `tests/unit/persistence/run-manifest.test.ts` — "records and verifies run-config fidelity and stance fields" (pass) |
| F-06 | Low | Implemented and verified | `src/farmbench/validity/bundles.ts#compareRunArchives` wired into `src/farmbench/cli/commands/compare-archives.ts#runCompareArchivesCommand` and exposed as `farmbench compare-archives` in `src/farmbench/cli.ts` | `tests/unit/cli.test.ts` — "archives and verifies a scored run using its stored run ID" (pass) |
| F-07 | Low | Implemented and verified | `src/farmbench/runner/dispatcher.ts#assertCatalogHashMatches` throws `TypeError('run is missing its catalog hash pin')` when `recorded === undefined` | `tests/unit/runner/catalog-pin-resume.test.ts` — "a run without a catalog hash pin fails closed on resume" (pass) |

### Intentional behavior changes

- F-02: A manifest whose fidelity label disagrees with the state's provenance now fails verification even when `runProvenanceFromState` falls back to `state.runConfig` (no in-memory provenance seam). Callers that relied on the previous permissive label comparison will now see `false`.
- F-03: `createRun` and `restoreRun` now reject a supplied catalog whose declared `hash` does not equal `hashCatalogBundle(catalog)`.
- F-05: Run manifests now persist fidelity and stance fields. Legacy manifests without those keys still verify, so backward compatibility is preserved.
- F-06: `compareRunArchives` is now reachable from the CLI; the `compare-archives` command was added to the public CLI surface.
- F-07: A stored run with no `catalogHash` pin now fails closed on session resume instead of opening against any loaded catalog.

