# Stage 5 — Row parsing

Question: trace `parseSnapshotRow`; does replay read exactly the rows in the committed range?

## The code

`persistence/snapshot-storage.ts#parseSnapshotRow`:

1. `decodeJsonArtifact(row.state_json, 'state snapshot')` → typed `PersistedDataError` on bad JSON.
2. `parsePersistedState(...)` → structural shape check for clock, finance, ledger, land, machinery, structures, inventory, fields, livestock, apiary, events, obligations, programs, notices, scheduled and work orders (`persisted-json.ts#parsePersistedState`). Clock ticks/day/yearIndex and cash are only required to be finite numbers in the default mode; a `strict` mode requiring safe integers exists but is not used here.
3. Recomputes `sha256HexUtf8(canonicalStringify(state))` and compares it with `row.state_hash` **only when the stored hash is non-null**; a mismatch throws `PersistedDataError('STATE_HASH_MISMATCH')`.
4. Runs the full `assertStateInvariants` hub, wrapping non-`PersistedDataError` throws as `INVALID_PERSISTED_DATA`.

For ledger/event rows the sibling `parseHashedRow` is stricter: a NULL `row_hash` is a `ROW_HASH_MISMATCH`, because migration v10 backfills every pre-existing row.

## Does replay read exactly the committed range?

Replay is snapshot-driven, not watermark-driven: `replay-cursor.ts#openReplayCursor` → `run-store.ts#readSnapshotStates` selects `state_snapshot` rows `ORDER BY id LIMIT ? OFFSET ?` and parses each through `parseSnapshotRow`. Therefore:

- Every committed snapshot frame is read exactly once (one SQL row → one frame), in commit order.
- No row can be skipped by a stale watermark; the watermark is not consulted.
- No row is duplicated: `state_snapshot` has one row per `(run_id, tick, state_hash)` by the write-side dedupe, and the reader does not join.
- Frame indices stay absolute under paging (`index: offset + index`).
- `readLatestSnapshotImpl` reads the same rows `ORDER BY id DESC LIMIT 1`, so "latest" and "replay tail" agree.

The transcript stream is bounded by `persistedTranscriptLength` in the session, and the day-log stream by `RunCheckpoint`; both are append cursors rather than table scans.

## F-02 (Medium) — a NULL state hash is accepted

`parseSnapshotRow` returns `{ state, stateHash: stored ?? recomputed }` when `state_hash` is NULL. The doc comment justifies it as "a genuinely old store", but after `openRunStore` there is no genuinely old store: read-only opens require the latest schema (`assertCurrentSchema`), and read-write opens run migrations, whose v5 step backfills every snapshot hash. `parseHashedRow` (v10) explicitly treats a NULL digest as a mismatch for exactly this reason. So the NULL branch is a fail-open hole in the one read path the docs describe as "snapshots store a state hash and re-verify it on every read" (`lat.md/provenance-integrity.md#Snapshot integrity`). It takes DB write access to exploit, but the tamper-evidence contract is about exactly that. Fix: throw `STATE_HASH_MISMATCH` on NULL, as `parseHashedRow` does (migration backfills use `parsePersistedState` directly and are unaffected).

## F-13 (Low) — inconsistent error typing on the same boundary

`parseSnapshotRow` reports malformed persisted data as `PersistedDataError`, while `run-store.ts#listSnapshotsImpl` throws a bare `TypeError` when `state_hash`/`year_index`/`day`/`phase` are NULL, and `restoreGridSnapshotsForReplay` can throw a bare `RangeError` from `restoreFieldGrid`. Callers that distinguish "corrupt evidence" from "programming bug" by error type see different classes for the same corruption depending on which reader touched it.

## What works

For every row written by this build the parse is exact: canonical hash recomputation plus the full invariant hub on every snapshot read, per-row digests on ledger/events, and closed enum parsing for outcomes. Replay cannot silently read a tampered payload unless the attacker also rewrites the stored hash (which is possible with DB access anyway) or nulls it (F-02).

Evidence: source-verified (`persistence/snapshot-storage.ts`, `persistence/persisted-json.ts`, `persistence/run-store.ts`, `runner/replay-cursor.ts`, `persistence/migrations.ts`); committed-artifact (`lat.md/provenance-integrity.md#Snapshot integrity`).
