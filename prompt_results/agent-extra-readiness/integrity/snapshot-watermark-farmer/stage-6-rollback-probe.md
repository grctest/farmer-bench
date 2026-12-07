# Stage 6: Rollback probe

Force a rollback and rescan; are already-committed rows skipped correctly without loss?

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | runner/store API | checkpoint and truncate |
| Reachable | Yes | batch rollback |
| Executed | source-verified (no probe) | |
| Effective | Partial | rows retained; cursor reset |
| Observable | Partial | no agent view of the retained tail |
| Settled/durable | Yes | |
| Repeatable | Partial | id collisions can throw |

## Trace

- `checkpointRunImpl` records max day-log/snapshot/transcript ids (`run-store.ts:1042-1074`).
- `truncateRunAfterImpl` deletes rows after the checkpoint but keeps ledger/events, then resets both watermarks to 0 (`run-store.ts:1076-1124`).
- Next `persistLedgerAndEvents` rescans from 0; unchanged rows hit `ON CONFLICT DO NOTHING` with matching payloads, so they are skipped idempotently (`snapshot-storage.ts:155-160, 190-220`).

## What works

No committed row is lost, and no duplicate is created: the primary key plus content check is the safety net.

## What is broken or missing

Retained future rows are still readable (F-07-2), and a reused id with different bytes aborts the commit (F-07-3).

## Fix

Scope retention explicitly and namespace ids per attempt.
