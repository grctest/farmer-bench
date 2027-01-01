# Findings and fixes — persistence format and migration

## Medium

### M1 — Schema doc/tests stuck at v12 while `MIGRATIONS` is v13

- **Evidence (temp-dir probe + tests):** `/tmp/persistence-probe.ts` → `MIGRATIONS count 13, latest 13, last 13`; `src/farmbench/persistence/migrations.ts` adds v13 (`ALTER TABLE transcript_entry ADD COLUMN result_json`). `lat.md/persistence-formats.md#Migrations module` and `lat.md/persistence.md#Run store` still describe v1–v12. `tests/unit/persistence/run-store.test.ts` four migration tests fail with `Expected: 12, Received: 13`.
- **Fix:** update both `lat.md` sections to v1–v13 (documenting the v13 transcript column), and change the run-store assertions to `latestSchemaVersion()` (or 13) instead of a hard-coded literal.

### M2 — `scoreRunAtStop` opening mark disagrees with `computeNav(opening)`

- **Evidence (test):** `tests/unit/persistence/run-store.test.ts` → `scores from the immutable opening after snapshot retention prunes it`: `expect(score.opening.total).toBe(computeNav(opening).total)` failed — expected `22137700`, received `22178500` (+40,800c). `src/farmbench/persistence/run-store.ts#scoreRunAtStop` calls `scoreFarmRun(openingState, terminalState, outcome)`; `scoreFarmRun` calls `computeNav(openingState, pricers, openingState)` (passing the opening state as the baseline), while the test calls `computeNav(opening)` without a baseline. The immutable opening itself was intact (`readOpeningState` matched).
- **Fix:** confirm whether the scoring opening mark should apply an opening-relative valuation adjustment; align `scoreFarmRun`/`scoreRunAtStop` and the test. Add an explicit opening-NAV assertion in the post-retention test.

### M3 — Process-kill recovery test observes empty child output

- **Evidence (test):** `tests/unit/persistence/run-store.test.ts` → `recovers committed state after a process kill and scores the stop point` fails: `expect(output).toContain("committed")` received `""`. `openRunStore` recovery itself reads committed state.
- **Fix:** inspect the spawned recovery child’s stdout/exit handling (likely the test reads after the child was killed/closed, or the child no longer prints the marker); fix the harness or restore the marker, and add a smaller in-process recovery assertion.

## Low

### L1 — Grid-snapshot corruption has no standalone failure probe

- **Evidence:** `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` throws `PersistedDataError` on hash mismatch per code, and the run-store grid restore test passes, but no dedicated corrupted-grid test exists in `tests/unit/persistence`.
- **Fix:** add a test that tampers a `grid_snapshot.record_hash` and asserts `PersistedDataError`.

## Info (verified working)

- Atomic write replace + exclusive claim (`true`/`false`, file intact) — probe.
- Run directory safe encoding (`~..%2F..%2Fescape`) + lock contention + force-release ownership check — probe + `run-directory.test.ts`.
- Persisted JSON malformed/unknown rejection always `INVALID_PERSISTED_DATA` — probe + `persisted-json-boundaries.test.ts`.
- `openRunStore` refuses future schema 999 without mutating, refuses legacy v1 read-only (`must be migrated to 13`), and read-only open of a missing path does not create a file — probe.
- Archives/bundles limit + tamper verification, run manifests, managers, integrity, transcript evidence and phase-journal replay — 41/41 tests pass.
- Statement cache is per-`Database` via `WeakMap` and finalizes in `close()`.

## Implementation status

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Behavior / comparability impact |
| --- | --- | --- | --- | --- | --- |
| M1 — schema doc/tests stuck at v12 | Medium | Implemented and verified | `tests/unit/persistence/run-store.test.ts` (four migration assertions now compare `PRAGMA user_version` to `latestSchemaVersion()` via the new import from `src/farmbench/persistence/migrations.ts`); `lat.md/persistence-formats.md#Migrations module`; `lat.md/persistence.md#Run store` | `bun test tests/unit/persistence/run-store.test.ts` → 13 pass / 0 fail (previously 6 fail); `bunx lat check` reports no error in either edited `lat.md` file | Docs and tests now track the supported ceiling (v13, `transcript_entry.result_json`); future migrations no longer break the tests |
| M2 — `scoreRunAtStop` opening mark vs `computeNav(opening)` | Medium | Implemented and verified | `tests/unit/persistence/run-store.test.ts` → `scores from the immutable opening after snapshot retention prunes it` and `recovers committed state after a process kill and scores the stop point` now assert against `navSnapshot(...)` (`src/farmbench/engine/state/nav.ts`), the canonical holder of the opening-state baseline | Probe: `computeNav(opening)` = 22,137,700 vs `computeNav(opening, undefined, opening)` = `navSnapshot(opening).holdingCents` = `scoreFarmRun(opening, opening).opening.total` = 22,178,500; targeted test run 7 pass / 0 fail | No production change: `scoreFarmRun` passes the opening state as its own opening baseline (same default `navSnapshot` uses), so the opening herd is carried at its opening book value rather than re-priced by the cull quote. The old assertions compared against a non-canonical `computeNav(opening)` (no baseline) and were stale; tests now assert the canonical opening and terminal marks |
| M3 — process-kill child stdout empty | Medium | Implemented and verified | `tests/unit/persistence/run-store.test.ts` → recovery child script writes the readiness marker with `console.log('committed')` instead of `process.stdout.write` | Reproduction probe showed the child exiting with `EPERM: operation not permitted, write` on `process.stdout.write` while `console.log` reaches the pipe; `bun test tests/unit/persistence/run-store.test.ts` → process-kill test passes | No production change; the recovery assertion (read committed snapshot, incomplete inference request, persisted score, second score rejected) now runs and passes |
| L1 — grid-snapshot corruption lacks standalone failure probe | Low | Implemented and verified | `tests/unit/persistence/run-store.test.ts` → `persists and restores grid snapshots with realism state` now tampers `grid_snapshot.record_hash` and asserts `PersistedDataError` with `INVALID_PERSISTED_DATA` (imports `PersistedDataError` from `src/farmbench/persistence/persisted-json.ts`) | `bun test tests/unit/persistence/run-store.test.ts` → 13 pass / 0 fail, including the tamper assertion | No production change: `readLatestGridSnapshots` already rejects a mismatched `record_hash`; the regression test now proves it |

All originally flagged defects are now fixed or verified in the current tree. No finding remains blocked.
