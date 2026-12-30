# Persistence and comparability

## Scope

SQLite run store, snapshots, manifests, archives, retention, scoring, and hash-chain validity for runs that cross a crop-year boundary.

Docs: `lat.md/persistence.md#Persistence#Run store`, `lat.md/persistence.md#Persistence#Manifests and archives`, `lat.md/persistence.md#Persistence#Canonical state and persistence`, `lat.md/provenance-integrity.md#Provenance and integrity#Snapshot integrity`, `lat.md/provenance-integrity.md#Provenance and integrity#Manifest and result sealing`, `lat.md/scoring.md#Scoring and outcomes`.

Source: `src/farmbench/persistence/run-store.ts#openRunStore`, `src/farmbench/persistence/archive.ts#buildRunArchive`, `src/farmbench/persistence/archive.ts#verifyRunArchive`, `src/farmbench/persistence/run-manifest.ts#manifestTimestampFromClock`, `src/farmbench/cli/commands/run.ts#persistScoredRun`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/validity/retention.ts`, `src/farmbench/runner/results.ts`.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| Store schema / migrations | `openRunStore` opens a versioned SQLite store with forward migrations and read-only schema assertion; `yearIndex` is part of persisted `FarmState.clock` | `source-verified` |
| Snapshot identity | `commitPhase`/`writeSnapshotImpl` dedupe on `(runId, tick, stateHash)` and verify state/ledger/event rows on read; a 2-year run continues the same chain | `source-verified` |
| Manifest timestamp | `manifestTimestampFromClock` uses `absoluteRunDay` and shifts the calendar year, so a year-1 state is not stamped in the opening year | `source-verified` |
| Archive roots | `buildRunArchive` hashes a path-sorted tree under a canonical root independent of horizon; `verifyRunArchive` recomputes it | `source-verified` |
| Scoring | `scoreFarmRun` reconciles opening to terminal NAV for the given states; it does not assume one year. `bankruptcyReason` remains the single outcome authority | `source-verified` |
| Retention | `indexRetainedEvidence` / `discoverRetainedEvidence` index by `runId`, not by year; replacement requires a verified `harness_error` and same seed | `source-verified` |
| CLI persistence of a multi-year scripted run | `persistScoredRun` writes the terminal state from `result.finalState` (or `clockAtTick(result.ticks)`); `runs`/`years` are not written into the run manifest's provenance fields | `source-verified` |
| Existing persistence unit tests | 15 pass, 3 fail (`migrates schema version 4`, `scores from immutable opening after retention`, `process-kill recovery`); not multi-year-specific | `runtime-probed` |

## Findings for this area

- **No year-boundary reset found** in snapshots, manifest timestamps, archive roots, or scoring.
- **Observation:** `--years N` is not recorded in the run manifest provenance (`RunManifest` has no horizon field; `persistScoredRun` does not pass one). The terminal state clock records the year index, so behavior remains inspectable, but a multi-year scripted run is not self-describing at the manifest level. If cross-run comparability should distinguish 365-day from 730-day scripted runs, add an optional `horizonDays` field to `RunManifest` (see [findings-and-fixes.md](findings-and-fixes.md), F9).
- The three failing run-store tests are pre-existing/environmental, not caused by this audit. They are recorded in [verification.md](verification.md).

## Runtime status

- `bun test tests/unit/persistence/run-store.test.ts tests/unit/persistence/run-manifest.test.ts tests/unit/persistence/archive.test.ts` — 15 pass, 3 fail.
- Full two-year scripted persistence probe was not completed (host load / timeout); see [verification.md](verification.md).
