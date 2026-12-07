# Stage 6: Tamper evidence

Whether an altered row fails integrity verification rather than being silently accepted.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | read/replay APIs |
| Reachable | Yes | any read of a tampered row |
| Executed | source-verified (no probe) | |
| Effective | Partial | hashed rows fail; NULL-hash rows pass |
| Observable | Yes | `PersistedDataError` with a code |
| Settled/durable | read-only | |
| Repeatable | Yes | |

## Trace

- `parseHashedRow`: recompute `sha256(canonical(decoded))`, throw `ROW_HASH_MISMATCH` when the stored digest differs (`snapshot-storage.ts:233-248`).
- `parseSnapshotRow`: `STATE_HASH_MISMATCH` (`337-342`).
- Both raise `PersistedDataError`, and callers do not catch-and-log them.

## What works

For rows written at schema v10 or later, tampering is detected at read time and blocks the read. This is the strongest part of the lens.

## What is broken or missing

Rows with a NULL `row_hash` are returned unverified (F-06-1), and a snapshot whose hash is NULL is accepted (F-06-3).

## Fix

Backfill digests, then fail closed on a missing digest.
