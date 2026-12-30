# 03 — Row parsing

Trace `parseSnapshotRow`; does it detect a row whose content was altered after commit?

**Verdict:** Yes. `parseSnapshotRow` re-derives the canonical digest, rejects missing or mismatched hashes with typed `PersistedDataError` codes, runs `assertStateInvariants`, and fails closed. The equivalent `parseHashedRow` guards ledger/event rows.

## Docs that define intent

- [[lat.md/persistence-formats.md#Snapshot storage module]]: "`parseSnapshotRow` verifies stored hashes on read … `parseSnapshotRow` re-verifies the hash and `assertStateInvariants` on every read, wrapping failures in `PersistedDataError`."
- [[lat.md/persistence-formats.md#Persisted JSON]]: "a NULL hash now fails closed instead of being replaced by the recomputed digest."
- [[lat.md/validity.md]]: integrity is surfaced through typed errors.

## Implementation (`source-verified`)

- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`:
  - `decodeJsonArtifact(row.state_json, 'state snapshot')` → typed `INVALID_PERSISTED_DATA` on malformed JSON (`src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact`).
  - `parsePersistedState(...)` validates load-bearing shape (clock, finance, ledger, land, machinery, collections).
  - Recomputes `sha256HexUtf8(canonicalStringify(state))` (raw SHA-256, not the domain-prefixed `canonicalHash`).
  - Rejects `state_hash === null` with `STATE_HASH_MISMATCH`.
  - Rejects a recomputed mismatch with `STATE_HASH_MISMATCH`.
  - Runs `assertStateInvariants(state)` and wraps any non-`PersistedDataError` failure as `INVALID_PERSISTED_DATA`.
- `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` (shared by `parseLedgerRow` / `parseEventRow`):
  - Decodes the payload, rejects a null `row_hash` with `ROW_HASH_MISMATCH`, recomputes `sha256HexUtf8(canonicalStringify(decoded))`, and rejects a mismatch with `ROW_HASH_MISMATCH`.

## Live-caller chain (`source-verified`)

- `parseSnapshotRow` ← `readSnapshotStates` (`src/farmbench/persistence/run-store.ts:679`), `readSnapshotImpl` (`run-store.ts:1025`), `readOpeningStateImpl` (`run-store.ts:1021`) ← `RunStore.readLatestSnapshot`/`readRun` ← session restore (`src/farmbench/runner/dispatcher.ts`), CLI `verify-run`, `replay-cursor.ts:84`.
- `parseHashedRow` ← `parseLedgerRow`/`parseEventRow` ← `readLedgerRows`/`readEventRows` (`src/farmbench/persistence/snapshot-storage.ts:294,304`) ← `RunStore.readLedgerEvidence`/`readEventEvidence` (`run-store.ts:648,651`) ← web route `src/_elysia/app/src/routes/runs.ts:288`, CLI `timeline.ts:38`, and `listEventEvidenceWithSeq`.
- `decodeJsonArtifact`/`parsePersistedState` are also used by migrations (`backfillOpeningStates`, `backfillNormalizedRecords`, `backfillStateHashes`), so legacy rows go through the same parsers.

## Runtime evidence (`runtime-probed`)

`probes/probe-postcommit.seed1.ts`:
- After `UPDATE state_snapshot SET state_json = json_set(...cashCents, 999999999)`: `store.readLatestSnapshot` threw `STATE_HASH_MISMATCH` (`blocked`).
- After rewriting a ledger `payload_json` with a changed memo: `readLedgerEvidence` threw `ROW_HASH_MISMATCH` (`blocked`).
- After rewriting an event `payload_json`: `readEventEvidence` threw `ROW_HASH_MISMATCH` (`blocked`).
- Replay read of the untouched store passed all row checks (19 ledger rows, 1 event row, 5 snapshot frames).

## What is missing / risky

- `parseSnapshotRow` validates `state_hash` against the *recomputed state* only. It does not cross-check that the snapshot's embedded `ledger.postings` / `events` match the normalized `ledger`/`events` table rows (the v10 `snapshotRowHashes` cross-check runs only during `backfillRowHashes`, i.e. on migration). This is the read-side counterpart of the F1 watermark gap: see `findings-and-fixes.md` F1.
- `parseSnapshotRow` returns `{ state, stateHash }` where `stateHash` is the raw digest; `get_observation` exposes the domain-prefixed hash, so an agent cannot directly compare the two (see `01-orientation.md` F2).

## Fix

- Add a `verifySnapshotRowMatchesLedger(db, runId, snapshotId)` check (reuse `snapshotRowHashes` logic from `src/farmbench/persistence/run-store.ts`) and call it from `verifyRun` and the replay path.
- Add a public read that returns both hash families via `src/farmbench/validity/state-identity.ts`.
