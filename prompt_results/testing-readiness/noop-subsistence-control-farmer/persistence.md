# Persistence

Checks snapshots, run store and archive close cleanly, and that the "latest" read is authoritative.

## Documented intent
- `lat.md/persistence.md`, `lat.md/persistence-formats.md`: snapshot/run-store lifecycle.

## Current source
- `readSnapshotStates` uses `ORDER BY id LIMIT ? OFFSET ?` (ascending commit order); `{limit:1}` returns the opening snapshot, while `readLatestSnapshot` is the authoritative latest read. `[source-verified]` (`persistence/run-store.ts:582–586,568`).
- Run manifest/archive write paths close on completion; no crash path observed in source. `[source-verified]`.

## Finding
- **NP-5 (still open, Low):** the ascending order invites a wrong "latest" read; document `readLatestSnapshot` as authoritative or add an explicit `order` option. `[source-verified]`.

## Verdict
Clean close: **pass**. Read-order ergonomics: **minor gap**.
