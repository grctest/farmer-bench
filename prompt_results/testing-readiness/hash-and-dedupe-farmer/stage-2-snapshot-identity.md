# Stage 2 - Snapshot identity

Objective: a `(run_id, tick, state_hash)` row must be unique, so a re-commit of identical state at the same tick neither duplicates snapshot rows nor mints duplicate derived timeline ids.

Design references: `lat.md/persistence.md#Canonical state and persistence`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/persistence-formats.md#Migrations module`, `lat.md/provenance-integrity.md#Snapshot integrity`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `writeSnapshotImpl` is exported and re-exported through `RunStore` (`snapshot-storage.ts:62`; `run-store.ts:491-496`, `:1202`). |
| Reachable | Yes | Phase commits, reflection retries and terminal writes all reach it (`run-store.ts:1179-1211`; `src/farmbench/runner/session-commit.ts:84-117`; `src/farmbench/season/attempt.ts:655-659`, `:715-719`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes at application level | `SELECT id ... WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1` then early return (`snapshot-storage.ts:77-82`). |
| Observable/recoverable | Yes | The reused id keeps day-log/snapshot/transcript watermarks stable (`session-commit.ts:62-75`). |
| Settled/durable | Yes | Dedupe check and insert run inside the caller transaction (`run-store.ts:1192-1210`). |
| Repeatable/economical | Yes | A retry skips the insert. |
| Enforced by schema | **No** | `idx_state_snapshot_dedup` is a plain `CREATE INDEX`, not `UNIQUE` (`src/farmbench/persistence/migrations.ts:199-200`); `idx_day_log_dedup` is likewise non-unique (`:201-202`). |

## Trace (source-verified)

- Writer: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62-107).
- Dedupe key: `(run_id, tick, state_hash)` where `state_hash` is the bare `sha256HexUtf8(canonicalStringify(state))` (lines 72-73), not the domain-prefixed facade hash.
- Derived row: `src/farmbench/persistence/run-store.ts#appendDayLogImpl` dedupes on `(run_id, day, phase, tick, payload_json)` with its own `SELECT` before `INSERT` (lines 1214-1237).
- Schema: `state_snapshot` is keyed by `id` only (`migrations.ts:29-37`); v10 adds the non-unique dedupe indexes (`:192-204`); `grid_snapshot` has `PRIMARY KEY (snapshot_id, field_id)` (v9, `:155-190`).
- Regression coverage: `tests/unit/p0-canonical-persistence.test.ts:131-176` asserts a retried reflection commit returns the same `snapshotId` and leaves one day-log row, and that a later tick still inserts.

## Observed state changes, rejection codes, score effects

| Path | Change | Rejection code | Score effect |
| --- | --- | --- | --- |
| Identical re-commit at one tick | Same snapshot id returned; no new timeline id | none | none |
| Different state at the same tick | Second row inserted (correct) | none | none |
| Two writers bypassing the run lock | Both `SELECT`s can miss and both `INSERT`s can succeed: duplicate rows | none (index is non-unique) | none directly; duplicated replay frames/timeline ids |
| Reused row with newer grid snapshots | Grid rows are not rewritten (`snapshot-storage.ts:82` returns before `:102-105`) | none | none; grid evidence can stay stale |

## Result

**Pass with caveats** in the single-writer run directory: the documented dedupe works and is regression-tested. The uniqueness guarantee is application-level only - the database index does not enforce it (F-50-3) - and a reused row skips grid/task/memory persistence, so identity excludes grid truth that lives outside `FarmState` (F-50-4).

`lat.md/persistence.md:35` describes the `SELECT`-then-reuse behavior accurately; it does not claim a DB constraint.
