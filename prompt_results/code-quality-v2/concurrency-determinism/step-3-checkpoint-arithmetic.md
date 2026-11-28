# Step 3 — Checkpoint arithmetic

Evidence: **[SRC]**.

- `session-commit.ts:68-70` merges `dayLogId`, `snapshotId`, and `transcriptId` with `Math.max(current, committed)` — idempotent under repeated commits.
- `session-commit.ts:111-112` trims the transcript with `splice(0, drop)` and updates `persistedTranscriptLength` via `Math.max`, so no line duplicates or disappears on commit replay.
- `snapshotSessionGrid:28-43` (finding 2) iterates `session.gridWorld.store.values()` in Map insertion order. `gridLiveChecksum` sorts keys before hashing, so telemetry is order-independent, but the returned *record array* order follows insertion. No current consumer hashes the array directly; the risk is a future seal over that array inheriting scheduling order. [SRC]

**Fix (finding 2, Low)**: sort `[...store.entries()]` by key before building `records`, and add a test that two insertion orders produce identical arrays. Pure ordering change; no value change.
