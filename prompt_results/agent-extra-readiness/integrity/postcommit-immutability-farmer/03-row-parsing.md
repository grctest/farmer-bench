# Stage 3 — Row parsing

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: `parseSnapshotRow` re-verifies the hash and `assertStateInvariants` on every read; `lat.md/provenance-integrity.md#Snapshot integrity`: a mismatch raises `PersistedDataError` rather than returning suspect state.

**Source-verified implementation.** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (`:328-350`):
1. `parsePersistedState(decodeJsonArtifact(row.state_json, 'state snapshot'))` (`:332-334`) — shape-narrows the JSON first.
2. `sha256HexUtf8(canonicalStringify(state))` (`:335`) recomputes the digest.
3. If `stored !== null && stored !== recomputed` it throws `PersistedDataError('STATE_HASH_MISMATCH', …)` (`:337-342`).
4. `assertStateInvariants(state)` (`:344`) is called inside a try/catch that wraps any non-`PersistedDataError` into `INVALID_PERSISTED_DATA` (`:345-348`).

**Live callers.** `readSnapshotImpl` (`snapshot-storage.ts:361-377`) → `readLatestSnapshotImpl` (`:353`) → `run-store.ts#readRun` (`:374`), `#readLatestSnapshot` (`:568`), `readOpeningStateImpl` (`:887`); and `run-store.ts#readSnapshotStates` (`:582-607`, parse at `:599`). So every snapshot read entry point passes through this gate. The unit test `tests/unit/persistence/integrity.test.ts:61-95` documents the expected `STATE_HASH_MISMATCH` on a `json_set` cash tamper, and `:97-150` documents invariant rejection even with `state_hash = NULL`.

**What works.** A tampered snapshot row is rejected before any state is returned; the read does not degrade to a warning or log. Legacy null hashes skip the digest comparison (`:336-337`), which is intentional for pre-v5 rows but see below.

**What is broken/missing.** A row whose `state_hash` is deliberately NULL (or left NULL by a migration) bypasses the tamper check entirely and relies only on `assertStateInvariants`. Invariants are structural and cannot detect an in-range value substitution (e.g. changing `finance.cashCents` from one valid positive integer to another). `tests/unit/persistence/integrity.test.ts:127-130` explicitly sets `state_hash = NULL` for its invariant test, confirming this path exists. There is no "null hash is evidence of a legacy row" marker in `FarmState`.

**Fix.** After migration v5 backfills hashes (`run-store.ts:824-829`), reject any row with `state_hash === null` at v10+ instead of silently trusting it; carry the row's schema version so a genuine legacy store can be distinguished from a stripped hash.

**Evidence class:** source-verified (implementation + test source). No runtime probe run.
