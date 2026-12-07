# Stage 3: Row parsing

Whether `parseSnapshotRow` detects a row whose content was altered after commit.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | `readSnapshotImpl`, `readSnapshotStates` |
| Reachable | Yes | every replay/restore read |
| Executed | source-verified (no probe) | |
| Effective | Yes for hashed rows | recompute and compare |
| Observable | Yes | typed `PersistedDataError` |
| Settled/durable | Yes | read-only |
| Repeatable | Yes | |

## Trace

- `parseSnapshotRow` (`snapshot-storage.ts:328-350`): decode JSON, parse state, recompute `sha256(canonical(state))`, compare with stored `state_hash`, throw `STATE_HASH_MISMATCH` on mismatch (`337-342`), then `assertStateInvariants` (`343-348`).
- `readSnapshotImpl` (`361-377`) and `readSnapshotStates` (`run-store.ts:609`) call it; the error propagates rather than being logged.

## What works

A tampered `state_json` fails the hash comparison and blocks the read. The failure is not advisory. This is the main positive result of the lens.

## What is broken or missing

A NULL `state_hash` skips the check (F-06-3), and the function does not reconcile the snapshot's ledger/events with the normalized rows (F-06-5).

## Fix

Fail closed on a missing hash after backfill, and cross-check normalized rows.
