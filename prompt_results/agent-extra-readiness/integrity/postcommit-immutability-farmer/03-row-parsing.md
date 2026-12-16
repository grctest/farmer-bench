# Stage 3 — Row parsing

Question: trace `parseSnapshotRow`; does it detect a row whose content was altered after commit?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` decodes `state_json`, recomputes `sha256HexUtf8(canonicalStringify(state))` and throws `PersistedDataError('STATE_HASH_MISMATCH')` when the stored `state_hash` differs, then runs `assertStateInvariants` before returning (source-verified, lines 330–360).
- Ledger/event rows use `#parseHashedRow`: a missing digest is a `ROW_HASH_MISMATCH` (not "unverified legacy"), and a digest disagreement throws the same typed error (lines 238–268).

## What is broken or missing

- Nothing; tampering is detected and blocks the read.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 238–268, 330–360.
