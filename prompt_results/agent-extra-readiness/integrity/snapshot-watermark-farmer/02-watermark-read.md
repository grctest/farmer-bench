# Stage 2 — Watermark read

Question: trace `readWatermarks`; does it return the authoritative committed cursor?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` reads `posting_watermark` and `event_watermark` from `run_meta` for the run, defaulting to 0 when absent (source-verified, lines 109–126).
- It is called only by `persistLedgerAndEvents` (same file, line ~146), and the schema gates it on version ≥ 5 (`readSchemaVersion`), so legacy stores rescan.

## What is broken or missing

- The watermark is a count, not a set of committed row ids. It is authoritative only because the ledger/event arrays are append-only and rollback resets it (F2).

## Evidence

- Source-verified: `snapshot-storage.ts` lines 109–170.
