# Stage 2: Posting commit

Whether `persistLedgerAndEvents` fixes a posting's content at commit.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | called from snapshot write |
| Reachable | Yes | every snapshot commit |
| Executed | source-verified (no probe) | |
| Effective | Yes | conflict check throws on change |
| Observable | No (internal) | |
| Settled/durable | Yes | SQLite row in one transaction |
| Repeatable | Yes | content-addressed |

## Trace

- `writeSnapshotImpl` calls `persistLedgerAndEvents` first (`snapshot-storage.ts:68`) inside the commit transaction (`run-store.ts:1192-1210`).
- Watermark read and rollback rescan (`snapshot-storage.ts:149-160`).
- `INSERT ... ON CONFLICT DO NOTHING` (`164-183`).
- On conflict, read the existing row and throw if `payload_json` or `row_hash` differ (`190-201`).
- Watermark advanced to the new array lengths (`222-229`).

## What works

The row is keyed by `(run_id, posting_id)` and its bytes are compared on every re-commit, so a posting cannot be silently rewritten through this path. This stage is fully functional.

## What is broken or missing

The check is scoped to rows at or after the watermark, so an earlier in-place mutation escapes it (F-06-2).

## Fix

Verify the whole prefix, or assert prefix stability against the stored rows, before advancing the watermark.
