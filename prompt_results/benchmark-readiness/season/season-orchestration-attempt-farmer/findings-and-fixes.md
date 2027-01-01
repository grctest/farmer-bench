# Findings and fixes — season orchestration attempt farmer

Severity: P0 blocks correctness/auditability, P1 misses a documented guarantee, P2 hardening.

## F1 (P1) — Journal write failures are advisory, not fail-closed
- **Where**: `src/farmbench/season/orchestration.ts#orchestrateSeason#recordProgress` catches any `appendSeasonProgress` error into `progressErrors`; `OrchestrationResult.progressErrors` is telemetry only.
- **Live caller chain**: `runSeasonCli` → `orchestrateSeason` → `recordProgress` → `appendSeasonProgress` (`src/farmbench/season/progress.ts`).
- **Observed**: code inspection; probe shows normal events `["started","started","completed","completed"]`. A failure would leave the season running and return `progressErrors`.
- **Fix**: propagate the error from `recordProgress` (or fail `orchestrateSeason`) when a terminal event cannot be appended; keep only optional telemetry in `progressErrors`.

## F2 (P1) — `get_season_manifest` exposes an unverified bundle
- **Where**: `src/farmbench/tools/registry/foundation.ts` `get_season_manifest` handler JSON-parses the manifest and only runs `isSeasonManifestBundle` (shape check). It does not call `readSeasonManifest`, so `attemptContentHash`, `archiveSeal`, `archiveContentSeal` and archive roots are never recomputed.
- **Live caller chain**: agent tool registry → `foundationToolEntries` → handler → `seasonManifestPath(loadSettings().dataDir, seasonId)`.
- **Observed**: code inspection; a hand-edited manifest still returns `OK` with the edited attempt.
- **Fix**: route the handler through `readSeasonManifest(settings.dataDir, seasonId, { verifyArchives: false })`, returning `VALIDATION_ERROR` on hash/seal failures, so the read-only tool path enforces the same integrity as the CLI.

## F3 (P1) — Archive-content seal is never written by the production season path
- **Where**: `src/farmbench/season/cli.ts#runSeasonCli` builds `orchestrationOptions` without `archiveContentReader`; `orchestrateSeason` only calls `closeSeasonArchiveContent` when it is supplied.
- **Live caller chain**: `runCli('season')` → `runSeasonCli` → `orchestrateSeason` → `writeSeasonManifest(..., archiveContentSeal)` (undefined in production).
- **Observed**: probe `manifest.sealStatus: sealed` has only `archiveSeal`; `archiveContentSeal` is absent. `readSeasonManifest` only recomputes archive bytes when `archiveContentSeal` is present.
- **Fix**: supply an `archiveContentReader` in `runSeasonCli` (reading `attempt.archivePath` bytes with `readFile`) so the seal binds archive content.

## F4 (P1) — Preflight does not abort on adapter construction failure
- **Where**: `src/farmbench/season/orchestration.ts#preflightModels` catches `resolveAdapter` throws and `continue`s.
- **Live caller chain**: `runSeasonCli` → `orchestrateSeason` → `preflightModels`.
- **Observed**: code inspection: no `results[modelKey]` entry is created, so `failedPreflight` is empty and the matrix proceeds to per-attempt harness errors.
- **Fix**: record an `ok: false` preflight entry (redacted message) in the catch branch so the existing abort error fires before any attempt runs.

## F5 (P2) — `assertCommonSeasonSeedSet` is published but has no live caller
- **Where**: `src/farmbench/season/manager.ts#assertCommonSeasonSeedSet`; only `src/farmbench/public/ops-season.ts` and tests reference it in `src/`.
- **Effect**: the documented "a reorder counts as a reseed" guard is not enforced on the season CLI or resume path.
- **Fix**: call it in `runSeasonCli` when comparing the committed seed record against a new run, or drop it from the published surface.

## F6 (P2) — `resume: true` without `dataDir` silently starts fresh
- **Where**: `src/farmbench/season/orchestration.ts#orchestrateSeason` computes `resumed` only when `options.resume === true && options.dataDir !== undefined`.
- **Effect**: an operator typo on the data directory reruns all attempts with no error, violating "resume without re-running finished attempts".
- **Fix**: throw a `RangeError` when `resume === true` and `dataDir` is missing.

## F7 (P2) — `readMaxParallelRuns` is a dead wrapper
- **Where**: `src/farmbench/season/orchestration.ts#readMaxParallelRuns` returns `options.maxParallelRuns ?? 1` after the caller already defaulted it.
- **Fix**: remove or inline it.

## Checks that did not run
- No live model/provider API was invoked. Preflight over the real network was not exercised; the scripted provider path was used.
- The full 365-day CLI season was not run (too slow/heavy for an audit); orchestration was exercised with `daysPerAttempt: 1`.

## Implementation status

All findings are closed in the current tree. F2 and F3 were already fixed by an earlier
pass; the integration checks below confirm them without redoing that work. The remaining
findings were implemented and verified in this pass.

### F1 (P1) — Journal terminal write failures fail closed — **Implemented and verified**
- **Files/symbols**: `src/farmbench/season/orchestration.ts#orchestrateSeason#recordProgress`,
  `SeasonProgressWriteError`, `runAttempt` catch (rethrows the journal error instead of
  mislabelling it a harness error).
- **Behavior**: a terminal (`completed`/`failed`/`interrupted`) journal append that fails now
  rejects `orchestrateSeason` with `Failed to persist season progress for <runId>: ...`. A
  non-terminal (`started`) append failure stays optional telemetry in `progressErrors`.
- **Evidence**: `tests/unit/season/season-resume.test.ts` →
  `a terminal progress write failure fails the season instead of resuming blind` (pass).
- **Impact**: intentional behavior change (previously advisory). No other path changes.

### F2 (P1) — `get_season_manifest` verifies the bundle — **Already fixed and verified**
- **Files/symbols**: `src/farmbench/tools/registry/foundation.ts#invokeE2` calls
  `readSeasonManifestSync` (`src/farmbench/season/manifests.ts`), which re-derives
  `attemptContentHash`, portable seal, `archiveSeal`, and `archiveContentSeal`, returning
  `VALIDATION_ERROR` on any mismatch and `NOT_FOUND` on `ENOENT`.
- **Evidence**: `tests/unit/tools/season-manifest.test.ts` (new tamper case: a hand-edited
  attempt with a stale `contentHash` returns `VALIDATION_ERROR`; missing season returns
  `NOT_FOUND`) → pass. `tests/unit/season/manifest-seal.test.ts` → 4 pass.

### F3 (P1) — Production CLI writes the archive-content seal — **Already fixed and verified**
- **Files/symbols**: `src/farmbench/season/cli.ts#runSeasonCli` supplies
  `archiveContentReader: (archivePath) => readFile(archivePath)` and passes it into
  `orchestrateSeason`, which calls `closeSeasonArchiveContent` /
  `assertSeasonCloseable` and persists `archiveContentSeal` through
  `writeSeasonManifest(..., archiveContentSeal, ...)`.
- **Evidence**: code inspection of the live `runSeasonCli → orchestrateSeason →
  writeSeasonManifest` chain; `tests/unit/season/manifest-seal.test.ts` →
  `publication requires an archive content seal and rejects a replaced archive` (pass).

### F4 (P1) — Preflight aborts on adapter construction failure — **Implemented and verified**
- **Files/symbols**: `src/farmbench/season/orchestration.ts#preflightModels` now records an
  `ok: false` `SeasonModelPreflight` entry (redacted message, `provider: 'unknown'`) when
  `resolveAdapter` throws, so the existing `Provider preflight failed before any attempt`
  abort fires before the worker pool starts.
- **Evidence**: `tests/unit/season/concurrency.test.ts` →
  `an adapter construction failure aborts at preflight before any attempt` (pass, zero
  provider invocations). The prior harness-exception test now sets `preflight: false` so it
  keeps testing the per-attempt harness-error path.

### F5 (P2) — `assertCommonSeasonSeedSet` has a live caller — **Implemented and verified**
- **Files/symbols**: `src/farmbench/season/orchestration.ts` now imports and calls
  `assertCommonSeasonSeedSet` on resume (`declaredBaseSeeds`, `readPreviousBaseSeeds`);
  `src/farmbench/season/manifests.ts#SeasonManifestBundle` persists `baseSeeds` and
  `writeSeasonManifest` accepts the ordered base seeds; `isSeasonManifestBundle` validates
  the optional field.
- **Behavior**: resuming a season with a reseeded, rerolled or reordered seed list fails with
  `Season attempts cannot reseed, reroll, or reorder a committed seed set.`
- **Evidence**: `tests/unit/season/season-resume.test.ts` →
  `resuming with a reordered committed seed set fails closed` (pass).

### F6 (P2) — `resume: true` requires a data directory — **Implemented and verified**
- **Files/symbols**: `src/farmbench/season/orchestration.ts#orchestrateSeason` throws
  `RangeError` when `resume === true && dataDir === undefined`.
- **Evidence**: `tests/unit/season/season-resume.test.ts` →
  `resume without a data directory is rejected rather than starting fresh` (pass).

### F7 (P2) — Dead `readMaxParallelRuns` wrapper removed — **Implemented and verified**
- **Files/symbols**: removed `readMaxParallelRuns` from
  `src/farmbench/season/orchestration.ts`; `orchestrateSeason` inlines
  `options.maxParallelRuns ?? 1`.
- **Evidence**: `tests/unit/season/concurrency.test.ts` →
  `scores are identical at pool size 1 and 2; oversize settings are capped` (pass).

### Extra finding from stage 08 — conflicting duplicate terminal progress records
- **Severity**: P2.
- **Files/symbols**: `src/farmbench/season/progress.ts#readResumableManifests` tracks the
  first terminal `contentHash` per `runId` and throws
  `Conflicting duplicate terminal progress record for <runId>` on a second, different
  terminal manifest.
- **Evidence**: `tests/unit/season/season-resume.test.ts` →
  `conflicting duplicate terminal progress records fail closed` (pass).

