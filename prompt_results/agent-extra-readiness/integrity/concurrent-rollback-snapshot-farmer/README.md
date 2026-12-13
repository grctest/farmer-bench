# Concurrent-rollback snapshot farmer - integrity audit (re-run)

Fresh audit of the current source for one narrow lens: **a failing transactional batch under
two contending provider sessions must restore every mutable seam exactly**. Prompt:
`prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Pass with Low edge-case gaps.** The batch snapshot covers the documented mutable seams,
keeps guard counters monotonic, deep-clones the grid, clears the roll-up cache and truncates
durable rows to the checkpoint. Findings are contract/edge-case gaps, not a leaking rollback.
See `findings-and-fixes.md` (0 Critical, 0 High, 0 Medium, 5 Low).

## Technical result

- Snapshot/restore: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`
  (`session-snapshot.ts:67-100`), `#restoreSessionMutable` (`:101-160`),
  `#cloneGridStore` (`:58-64`), driven by `src/farmbench/runner/dispatcher.ts#invokeBatch`
  (`dispatcher.ts:1675-1812`; snapshot at `:1718`, restore at `:1748`).
- Monotonic counters: failure counts and locked calls are max-merged on restore
  (`session-snapshot.ts:124-135`), so a failed batch cannot erase its strikes.
- Grid: per-entry `DirtyChunks` restore, `structuredClone` of the field, sliced typed arrays
  (`:45-57`), store replaced (`:141-144`), roll-up entries cleared (`:147`).
- Store: `truncateRunAfter(checkpoint)` and `lastCommitted = checkpoint` (`:151-159`).
- Concurrency: `ProviderSemaphore` (`src/farmbench/runner/semaphore.ts:19-111`) caps provider
  calls; the run-directory lock (`src/farmbench/persistence/run-directory.ts:237-292`)
  serializes writers; `mergeCommittedCheckpoint` (`runner/session-commit.ts:62-75`) keeps
  watermarks monotonic.
- Transcript bound: `MAX_TRANSCRIPT_ENTRIES = 5000` (`runner/limits.ts:19`) trimmed at commit
  (`session-commit.ts:109-116`).

## Economic result

No settlement or profitability rule is exposed by this lens; no season was re-run.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (docs/tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1, two sessions on one
  run directory, force a mid-batch failure, compare restored state and counters with the
  pre-batch snapshot.
- Design docs read: `lat.md/runner-internals.md`, `lat.md/engine-support.md`,
  `lat.md/invariants.md`, plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Mutable seam coverage | [01-orientation-and-mutable-seam-coverage.md](01-orientation-and-mutable-seam-coverage.md) |
| 3 Monotonic counters, 4 Grid and cache | [02-monotonic-counters-and-grid-cache.md](02-monotonic-counters-and-grid-cache.md) |
| 5 Evidence | [03-evidence-and-settlement.md](03-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
