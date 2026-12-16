# Stage 2 — Version read

Question: trace `readSchemaVersion`; does it return the authoritative `PRAGMA user_version` on every path?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` executes `PRAGMA user_version` and returns the single row value (source-verified, lines 23–27).
- It is the only version reader used by `openRunStore`, `migrate`, `assertCurrentSchema`, `assertSupportedSchemaVersion` and the v5 watermark gate in `persistLedgerAndEvents` (line 149).

## What is broken or missing

- Nothing; the pragma is the schema authority and every gate reads it through this one function.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 23–27; `run-store.ts` version gates.
