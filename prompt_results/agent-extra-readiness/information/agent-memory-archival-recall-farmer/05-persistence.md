# Stage 5 — Persistence

## Question

Do sections, entries and the archive survive a session persist/restore?

## Intended contract

`lat.md/agent-memory.md#Archival:27-33` and `lat.md/engine-support.md#Memory and physics`: memory is persisted with the rest of session state so a restored run keeps sections and archive.

## Evidence

- **Source-verified:** `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory:291-319` writes the entire memory object via `canonicalStringify(state.memory ?? {sections:{},scratchpad:''})` into `memory_snapshot.memory_json` (`:312-317`). It is called from `snapshot-storage.ts:102` and `run-store.ts:971`.
- **Source-verified, gap:** no code in `src/` SELECTs `memory_snapshot.memory_json` (the table has INSERT/DELETE only: `snapshot-storage.ts:49,312`, `run-store.ts:1046`, `migrations.ts:57`). Restore uses `parseSnapshotRow:327-346`, which parses `state_json` (which contains memory) and calls `assertStateInvariants` (`:344`). So archive survival is via `state_json`, not the "authoritative normalized read model" the doc describes.
- **Source-verified, gap:** `assertStateInvariants` (`state/invariants.ts:104-159`) has no memory validator; a malformed archive or negative `archiveOverflowCount` in persisted state is not rejected by the persisted-read gate.
- **Runtime-probed:** archive pages and overflow count were readable from live session state after 1,005 patches; a full persist/restore cycle was not executed in this audit (no SQLite probe was run), so survival across an actual restore is **source-inferred**, not runtime-probed.

## Verdict

**Source-inferred survival; two reporting gaps.** Findings F1 and F2 in [findings-and-fixes.md](findings-and-fixes.md).
