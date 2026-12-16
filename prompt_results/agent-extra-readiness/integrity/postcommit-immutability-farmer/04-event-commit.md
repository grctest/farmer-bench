# Stage 4 — Event commit

Question: confirm events, not just ledger postings, are written through the same immutable append path.

## What works

- The event loop in `persistLedgerAndEvents` mirrors the posting loop exactly: `INSERT INTO events ... ON CONFLICT (run_id, event_id) DO NOTHING`, then payload/hash equality, throwing `event <id> changed after commit` (source-verified, lines 228–265).
- `readEventRows` verifies every event digest on read via `parseEventRow`.

## What is broken or missing

- Same error-typing gap as postings (F1).

## Evidence

- Source-verified: `snapshot-storage.ts` lines 228–300.
