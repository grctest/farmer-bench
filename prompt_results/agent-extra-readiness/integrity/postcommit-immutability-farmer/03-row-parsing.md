# Stage 3 — Row parsing

**Lens question:** trace `parseSnapshotRow`. Does it detect a row whose content was altered
after commit, or does it accept it silently?

**Evidence label:** source-verified.

## Contract

- [[lat.md/persistence-formats.md#Snapshot storage module]]: "`parseSnapshotRow` re-verifies the
  hash and `assertStateInvariants` on every read, wrapping failures in `PersistedDataError`."
- [[lat.md/provenance-integrity.md#Snapshot integrity]]: "A mismatch raises `PersistedDataError`
  instead of returning suspect state."
- [[lat.md/simulation.md#Farm state and invariants]]: the invariant hub runs on snapshot reads and
  is a single fail-fast gate.
- [[lat.md/persistence.md#Canonical state and persistence]]: `parsePersistedState` "also accepts
  an optional strict mode … the default one-argument path keeps legacy snapshots loadable".

## Implementation trace

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 338–360):

1. `decodeJsonArtifact(row.state_json, 'state snapshot')` — malformed JSON becomes
   `PersistedDataError('INVALID_PERSISTED_DATA')`.
2. `parsePersistedState(...)` — validates the load-bearing shape (`src/farmbench/persistence/persisted-json.ts:100–188`),
   **non-strict**.
3. `sha256HexUtf8(canonicalStringify(state))` recomputes the digest.
4. `if (stored !== null && stored !== recomputed) throw STATE_HASH_MISMATCH` (lines 346–352).
5. `assertStateInvariants(state)` inside a try/catch that converts non-`PersistedDataError` throws
   to `INVALID_PERSISTED_DATA` (lines 353–358).
6. Returns `{ state, stateHash: stored ?? recomputed }`.

Live callers:
- `snapshot-storage.ts#readSnapshotImpl` ← `readLatestSnapshotImpl` ← `RunStore.readLatestSnapshot`
  / `readRun`;
- `RunStore.readSnapshotStates` (`run-store.ts:607–632`) ← `openReplayCursor`
  (`replay-cursor.ts:76–103`), the dashboard frame route (`runs.ts:578`), and replay resume
  (`replay.ts:215`);
- `readOpeningStateImpl` (`run-store.ts:958–971`) ← `RunStore.readOpeningState` ←
  `scoreRunAtStop` (`run-store.ts:412–483`).

## What works

- A `state_json` edit that leaves `state_hash` stale is rejected with `STATE_HASH_MISMATCH`.
  This is the documented tamper check and the unit suite pins it
  (`tests/unit/persistence/integrity.test.ts:62–96`).
- A shape-valid but invariant-breaking state is rejected even when the hash is nulled
  (`integrity.test.ts:98–151`).
- `run_opening.state_hash` is `NOT NULL` (migration v8, `migrations.ts:157–164`), and
  `parseSnapshotRow` also invariant-checks the opening state on read, so scoring cannot silently
  invent a replacement baseline.
- Malformed JSON and bad shapes fail closed with typed codes.

## What is broken or missing

1. **A NULL `state_hash` is trusted.** Lines 346–352 skip verification when `stored === null` and
   return the recomputed hash. Migration v5 backfills every existing row
   (`run-store.ts:1025–1049`), and the schema is at v10 for any readable store, so a null hash
   after that is tampering, exactly as the v10 comment for `row_hash` says
   (`migrations.ts:189–192`). The parallel `parseHashedRow` treats a null digest as
   `ROW_HASH_MISMATCH` (`snapshot-storage.ts:238–258`), but the state-row path does not. A
   tampered `state_json` with `state_hash = NULL` is accepted if invariants pass (for example a
   changed notice message, machine hour reading or lot grade). (Finding F1.)
2. **Metadata columns are never checked against the state.** `readSnapshotStates` returns the
   `tick` column beside `parsed.state.clock` with no equality check (`run-store.ts:625–629`), and
   `listSnapshotsImpl` trusts `year_index/day/phase/state_hash` (`run-store.ts:1223–1272`). Those
   columns are outside `state_hash`, so an edit reorders replay frames or shows a false clock
   while every hash still verifies. (Finding F4.)
3. **Canonicalization failures escape the typed error.** `canonicalStringify` at line 345 runs
   outside the try/catch. It throws `TypeError` for unsafe integers, non-finite numbers, cycles or
   accessor properties, so a tampered row with such a value raises a bare `TypeError` rather than
   `PersistedDataError` as documented. (Finding F8.)
4. **The strict parse option has no live caller.** `parsePersistedState(value, { strict: true })`
   is implemented and documented (`persistence.md:35`) but no source file passes it; only
   one-argument calls exist (`snapshot-storage.ts:342`, `run-store.ts:1006,1040,1105`,
   `invariants-standing-reload.ts:23`). The load-bearing numeric/collection checks it adds are
   therefore never applied to a snapshot read. (Recorded as F13.)
5. Non-strict parsing deliberately relies on the invariant hub for everything else. That is a
   documented trade-off, but it means the tamper verdict for a null-hash row depends entirely on
   invariants, which check structure, not record identity.

## Fix

- Treat a NULL `state_hash` as `STATE_HASH_MISMATCH` whenever the store schema is ≥ 5 (pass the
  schema version into `parseSnapshotRow` or require a non-null digest), and add a migration that
  rebuilds `state_snapshot` with `state_hash TEXT NOT NULL`. Keep a legacy branch only for a
  pre-v5 store, which read-only access already refuses.
- Derive `tick/day/phase/yearIndex` from the parsed state and reject a mismatch with the columns
  (or drop the columns from the read path and use `json_extract`-free state reads).
- Wrap the canonicalization in the same try/catch as the invariants and rethrow
  `PersistedDataError('INVALID_PERSISTED_DATA', ...)`.
- Either use the strict parse on the snapshot path or delete the option so docs and code agree.
