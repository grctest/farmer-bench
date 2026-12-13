# Verification - concurrent-rollback snapshot farmer (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (docs).

## Verified

| Claim | Evidence |
|---|---|
| Snapshot captures the documented mutable seams | `src/farmbench/runner/session-snapshot.ts:11-35`, `67-100` |
| Restore reassigns each seam and truncates the store | `session-snapshot.ts:101-160` |
| Failure counts / locked calls are max-merged (monotonic) | `session-snapshot.ts:124-135` |
| Grid entries are deep-cloned with `DirtyChunks` and typed arrays | `session-snapshot.ts:45-64` |
| Roll-up cache entries are cleared on restore | `session-snapshot.ts:147` |
| Roll-up telemetry counters are not restored | `engine/spatial/parallel/rollup-cache.ts:36-46`; `session-snapshot.ts:101-160` |
| `run` is snapshotted/restored by reference | `session-snapshot.ts:71`, `106` |
| Transcript is restored by length only | `session-snapshot.ts:136-139`; trim at `session-commit.ts:109-116`; `limits.ts:19` |
| `harnessErrors` is not snapshotted | `SessionMutableSnapshot` (`session-snapshot.ts:11-35`); `dispatcher.ts` fault append |
| Batch rolls back on first failure and marks prior results | `dispatcher.ts:1718`, `1748-1812` |
| Run lock serializes writers | `persistence/run-directory.ts:237-292` |
| Semaphore caps provider calls only | `runner/semaphore.ts:19-111` |
| Checkpoint watermarks merge by max | `runner/session-commit.ts:62-75` |
| Operator telemetry exposes limits, locks and spatial stats | `runner/dispatcher.ts:572-645` |
| `capacityResources` is not mutated after construction | grep finds no assignment; `engine/scheduler/capacity.ts:476-...` is pure |

## Not verified

- No two-session, forced-failure probe was run: forbidden by the re-run rules. Fixed setup if
  run later: seed 1, two sessions against one run directory, fail a batch mid-way, compare
  restored `run.state`, counters, transcript and grid with the pre-batch snapshot.
- No fixed-seed season was run, so no `--seed 1` dispatcher probe result exists in this audit.

## Queries used

- `grep -rn "snapshotSessionMutable|restoreSessionMutable" src --include=*.ts`
- `grep -n "transcript" src/farmbench/runner/dispatcher.ts`
- `grep -n "MAX_TRANSCRIPT_ENTRIES" src/farmbench/runner/limits.ts src/farmbench/runner/session-commit.ts`
- `grep -n "rollupCache" src/farmbench/runner/session-snapshot.ts src/farmbench/engine/spatial/parallel/rollup-cache.ts`
- `grep -rn "capacityResources =" src/farmbench --include=*.ts`
- reads of `session-snapshot.ts`, `dispatcher.ts` (`invokeBatch`, telemetry), `session-commit.ts`,
  `semaphore.ts`, `run-directory.ts` (lock), `rollup-cache.ts`.
