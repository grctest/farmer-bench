# Stage 1: Orientation

Whether observation tools surface committed rows and their integrity metadata before any mutation.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Partial | replay/ledger views exist; no actor-visible "integrity status" |
| Reachable | Yes | `RunStore` readers |
| Executed | source-verified (no probe) | |
| Effective | Partial | hashes are verified on read, not shown |
| Observable | Yes for rows, no for watermark | `replay-cursor.ts#frameLedgerView` (149-159) |
| Settled/durable | Yes | rows persisted |
| Repeatable | Yes | |

## Trace

- Ledger/event read models: `run-store.ts:575-585` returning `readLedgerRows`/`readEventRows` (`snapshot-storage.ts:266-284`).
- Replay frames over committed snapshots: `runner/replay-cursor.ts#openReplayCursor` (75-102), `#frameLedgerView` (149-159), `#frameEventsView` (162-172).
- Append watermarks are internal only (`readWatermarks`, `snapshot-storage.ts:111-126`) and are not surfaced to the agent.

## What works

An agent can inspect committed postings and events through replay views and get a typed error if a stored row was tampered with.

## What is broken or missing

There is no observation that shows the watermark or the row-hash status, so the agent cannot reason about what has been committed versus merely in memory. Low severity.

## Fix

Expose a read-only integrity summary (posting/event watermark, last verified row id, hash status) on the replay/observation surface.
