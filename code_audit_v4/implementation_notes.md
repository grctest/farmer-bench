# Implementation Notes — First Fix Batch

Date: 2026-11-15

This file records the fixes implemented from the audit. It is intentionally separate from the findings so the audit remains an objective snapshot.

## Completed in this batch

### 1. Immutable opening state and deterministic scoring (BI-01)

- Added run-store schema v8 with a `run_opening` table.
- `createRun` now writes the opening state once, in the same transaction as the initial snapshot.
- `scoreRunAtStop` reads the opening state from `run_opening`; it no longer reads `ORDER BY id ASC` after retention has pruned the original snapshot.
- Migration v8 backfills `run_opening` only when the earliest surviving snapshot is tick 0. A legacy run whose opening was already pruned now fails closed instead of silently scoring a later state.
- `readOpeningState(runId)` is exposed on the run store/reader.
- Scoring rejects a terminal snapshot whose tick precedes the opening state.
- The failure path in `executeAttemptInner` writes the stop-point snapshot before `failManagedRun`, so failed attempts are not scored from the previous Night checkpoint.
- Added a regression test with retention 2: after pruning the original snapshot, scoring still uses the immutable opening.
- Updated migration expectations from schema 7 to 8.

### 2. Simulated-horizon control (BI-02)

- Added `absoluteRunDay(yearIndex, day)` to `core/calendar.ts`.
- `ToolSession`/`SessionOptions` now accept `horizonEndAbsoluteDay`.
- Multi-day `end_phase({ wake_in_days })` requests are clamped to the remaining horizon; the result records `requestedDays` and `clampedToDays`.
- `executeAttemptInner` now drives attempts by absolute simulated day rather than provider-loop iteration count.
- Provider-day results expose `simulatedDays`.
- Attempt manifests now record `simulatedDays`, `providerDays`, and `phasesCompleted`.
- Stewardship horizon uses actual simulated days.
- Added a sleep-clamp regression test (7-day request, 2-day horizon → 2 simulated days).
- Added a provider-loop progress guard to prevent an accidental infinite loop.

### 3. Safe grid rollback (PF-01 / EH-02)

- Replaced raw `structuredClone(session.gridWorld.store)` with an explicit clone that reconstructs `DirtyChunks` and preserves its methods.
- Added `cloneGridStore` in `runner/session-snapshot.ts`.
- Added a realism regression test that fails a batch, verifies the restored grid entry still works, and advances another phase.
- The full-grid clone cost remains a performance follow-up (see `performance_concurrency.md`, PF-04/PF-01 extensions); correctness is restored first.

### 4. Result-card evidence propagation (BI-03)

- `finishManagedRun` and `failManagedRun` accept optional `ManagedRunEvidence` (`usage`, `conduct`, `stewardship`).
- Orchestration now passes the attempt's normalized usage, conduct, and stewardship into the per-run result card.
- `manifestsToResultRecords` now includes normalized usage when building report leaderboards.
- Added `normalizeRunUsage` so provider totals that do not equal prompt + completion cannot produce an invalid result card.
- Added a run-manager regression test asserting usage survives into the result card and loaded records.

### 5. Provider evidence (BI-04, partial)

- `TranscriptEntry` now carries optional `responsePreview`, `finishReason`, `actualModel`, and `provider`.
- Successful and tool-batch-failure entries retain a redacted, 4 KiB response preview plus the finish reason and actual model.
- `exportTranscript` carries the new optional fields.
- Provider turns persist these fields through the existing transcript-entry spread.
- Added assertions in the provider protocol test for finish reason, actual model, and provider identity.

## Second batch

### 6. Harness-failure evidence (BI-07)

- `executeAttemptInner` wraps post-session failures in an internal `AttemptHarnessFailure` carrying the real adapter name and opening state.
- Harness manifests now use the real provider identity instead of the synthetic `provider: "harness"` whenever it is known.
- `recordHarnessFailure` uses the attempt's actual opening state; its fallback still records the provider name and explicitly unavailable evidence.
- Harness recovery continues to respect difficulty/ruleset/spatial/livestock options when it must recreate an opening state.

### 7. Context overflow classification (BI-12)

- Added `context_overflow` to `DayOutcome` and `FailureClass`.
- `runProviderDay` now returns `outcome: "context_overflow"` / `failureClass: "context_overflow"` instead of reporting a provider failure.
- `seasonFailureClass` maps context overflow to the non-rankable `harness_error` class.
- Added result-schema support and updated the provider contract test.

### 8. Provider discovery timeouts (BI-09 partial)

- Added `ProviderDiscoveryOptions` (`signal`, `timeoutMs`) to the adapter contract.
- OpenRouter and Ollama `listModels`/`preflight` calls are bounded by `withProviderTimeout` (default 30s).
- Season preflight passes the season abort signal and a configurable `preflightTimeoutMs` (default 30s).
- Mock/scripted adapters accept the optional discovery options without changing behavior.
- The remaining BI-09 work is consolidation into one preflight service; duplicate CLI/orchestration calls still exist.

### 9. NAV-basis visibility (BI-05 partial)

- Leaderboard entries now carry an optional `navBasis` of `holding`, `forced`, or `mixed`.
- Validation rejects an entry whose declared basis disagrees with its run outcomes.
- Ranking still uses the existing terminal totals by default. The basis is now explicit rather than silently mixed; a forced-only or dual-board ranking policy remains a follow-up because it changes published scores.

### 10. Reflection and observation hot paths (PF-02/PF-03)

- Replaced the process-global unbounded content-revision map with a per-session bounded tracker (1,024 content entries) plus object-identity caching.
- Posting reflection detection now scans only the append-only suffix rather than allocating a set of every historical posting.
- Session rollback snapshots/restores the reflection tracker's posting watermark and revision counter.
- `buildObservation` accepts a precomputed `navCents`; the provider prompt path passes the cached facade snapshot NAV instead of rescoring the state on every prompt.

### 11. Publication and comparison integrity (BI-11 partial)

- The `leaderboard` CLI now requests a sealed season manifest (`allowUnsealed: false`), so a publication leaderboard cannot be built from a legacy/unsealed manifest without an explicit diagnostic path.
- `compareRunResultRecords` now includes schema version, replicate identity, exclusion/failure fields, and the provenance fingerprint in comparison output.
- Full archive-content verification at manifest read time and a versioned scoring-policy hash remain follow-ups.

## Third batch

### 12. Season progress journal and resume (BI-06)

- Added `season/progress.ts`: append-only JSONL progress records with durable sync, including terminal manifests.
- `orchestrateSeason` records `started`, `completed`, `failed`, and `interrupted` events when a data directory is configured.
- Unfinished attempts are explicitly recorded as interrupted after the worker pool drains instead of disappearing.
- Added `readSeasonProgress` and `readResumableManifests`; terminal manifests are content-hash checked before reuse.
- Added `--resume` to the season CLI and `resume` to `OrchestrationOptions`; resumed attempts are not re-executed.
- Progress write failures are returned as `OrchestrationResult.progressErrors` instead of being silently ignored.
- Added progress-journal and resume regression tests.

### 13. Archive memory behavior (PF-06 partial)

- `exportRunBundle` now passes `Bun.file(...)` blobs to `Bun.Archive.write` instead of reading every run file into memory.
- Bundle verification hashes small files directly and streams larger files.
- Compressed-bundle ingestion still uses `Bun.Archive`'s in-memory constructor; that remains a follow-up.

## Verification run

- `node_modules/.bin/tsc --noEmit` — passed.
- `node_modules/.bin/biome check src tests` — passed.
- Bun runtime tests were not executable in this environment (`bun` is not installed). The new tests are written for the existing `bun test` harness.

## Not yet implemented (next batches)

| Audit item | Status | Notes |
|---|---|---|
| BI-05 NAV-basis leaderboard fairness | Partial | Basis is labeled/validated; ranking policy remains unchanged |
| BI-06 incremental season progress/resume | Implemented (first pass) | Progress journal, interrupted records, resume flag |
| BI-07 harness-failure identity/opening evidence | Implemented (first pass) | Preserves real provider/opening when available |
| BI-09 preflight timeout/unification | Partial | Timeouts/signals implemented; duplicate preflight calls remain |
| BI-11 publication seal defaults | Partial | Leaderboard fails closed on unsealed manifests; archive hash verification remains |
| BI-12 context-overflow classification | Implemented (classification) | Deterministic trim ladder remains a follow-up |
| IG-01 grid snapshot persistence | Pending | Build on the safe clone above |
| IG-02 rollup cache wiring | Pending | Needs per-run cache identity first |
| PF-02 observation/NAV caching | Implemented (NAV reuse) | Broader observation cache remains optional |
| PF-03 bounded reflection tracker | Implemented | Per-session bounded content cache and suffix scan |
| PF-05 persistence / PF-06 archive streaming | Partial | Archive export/verify streamed; persistence statement/index work remains |
| CS-01 structural splits | Pending | Maintainability batch after correctness fixes settle |

## Compatibility notes

- `run_opening` is additive and does not change the existing snapshot contract.
- Result cards remain schema version 1/2; usage/conduct/stewardship are optional fields already present in the schema.
- New attempt-manifest fields are optional for readers; old manifests remain readable.
- The sleep clamp only activates when a session has a declared horizon. Direct/unbounded callers retain the previous behavior.
- No comments were removed. The new comments document the new invariants and failure behavior.
