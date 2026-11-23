# Stage 3 — Row parsing

## Question

Does `parseSnapshotRow` reject or flag a snapshot row whose content was altered after commit?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module:47` says `parseSnapshotRow` "verifies stored hashes on read." `lat.md/provenance-integrity.md#Snapshot integrity:15-17` says snapshots store a state hash, re-verify on every read, and a mismatch raises `PersistedDataError` rather than returning suspect state. `lat.md/persistence.md#Run store:7-11` says "Snapshots are content-hashed so tampered state fails verification on read." `lat.md/cli-and-operations.md#Verification depth:37-41` says domain invariants also run before verification.

## What works

- `parseSnapshotRow` (`snapshot-storage.ts:242-258`) decodes `state_json` with `decodeJsonArtifact` and `parsePersistedState`, recomputes `sha256HexUtf8(canonicalStringifyCached(state))`, and throws `PersistedDataError('STATE_HASH_MISMATCH', 'snapshot state hash does not match its stored digest')` when the stored hash differs (lines 246-256). A null stored hash is accepted as a genuinely legacy row (line 251) — backfilled by `backfillStateHashes` (`run-store.ts:920-944`).
- Every snapshot read funnels through it: `readSnapshotImpl:269-285`, `readLatestSnapshotImpl:261-266`, `readOpeningStateImpl:867-879`, `readSnapshotStates:573-598` (via `run-store.ts:590`), and `readRun:352-385`. There is no read path that returns raw `state_json`, so the fail-closed behavior is centralized.
- **Probe confirms it works.** `persistence.ts` altered a committed `state_snapshot.state_json` (incrementing `finance.cashCents`) and observed: `readLatestSnapshot` threw `PersistedDataError / STATE_HASH_MISMATCH / "snapshot state hash does not match its stored digest"` with `isPersistedDataError:true`; `readSnapshotStates` threw the same. This is a hard failure, not a log line.
- Full-season evidence: `full-year-v2.ts`/`replay-check.ts` found `framesHashConsistent:true` on all retained frames, so valid rows verify cleanly.
- `verify-run` adds domain checks (`cli/commands/verify-run.ts#runVerifyRun:27-36` calls `assertStateInvariants`) plus manifest and archive verification (lines 37-47).

## What is broken or missing for an AI agent

- **Only the snapshot row is covered.** `parseSnapshotRow` takes `{state_json, state_hash?}`; it never sees the `ledger` or `events` tables. The durable normalized rows are therefore outside the tamper check (findings F1/F4).
- **The error is invisible to the agent.** The failure is thrown inside `RunStore` reads used by the operator CLI/replay layer; no dispatcher tool exposes a verification result. An agent whose state was tampered would simply receive an exception through an operator path it does not own (stage 1/F3).
- **Legacy null-hash rows are trusted.** Line 251 skips verification when `state_hash` is null. `backfillStateHashes` normally fills these on migration v5, but a null hash in a migrated or hand-constructed row would be accepted silently.

## Fix

1. Extend verification to the normalized rows: add `verifyLedgerAndEvents(db, runId)` that recomputes each stored row hash and throws `PersistedDataError('ROW_HASH_MISMATCH', …)`; call it from `run-store.ts#readRun`, `#readSnapshotStates`, `#readLatestSnapshot`, and `cli/commands/verify-run.ts#runVerifyRun`.
2. Expose a boolean/structured verification result through the new `get_snapshot_integrity` tool so an agent sees `verified:false` rather than an unhandled operator exception.
3. Fail closed on a null `state_hash` for non-legacy runs: treat null as a mismatch unless an explicit `allowLegacyUnhashed` option is passed by the migration reader.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`, `#readSnapshotImpl:269-285`, `#readLatestSnapshotImpl:261-266`; `src/farmbench/persistence/run-store.ts#readRun:371`, `#readSnapshotStates:590`, `#readOpeningStateImpl:867-879`, `#backfillStateHashes:920-944`; `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:9-64`; probe `persistence.ts` (`afterSnapshotTamper`) and `replay-check.ts`.
