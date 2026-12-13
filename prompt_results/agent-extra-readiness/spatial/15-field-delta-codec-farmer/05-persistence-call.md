# Stage 5 — Persistence call

Question: find the live caller that writes grid records; does it carry the field-level delta, not the bench delta?

## What the source shows

- `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:53-84`) is called with `GridSnapshotRecord[]` produced by `snapshotSessionGrid` (`src/farmbench/runner/session-commit.ts:29-41`) on phase commits.
- For each record it calls `encodeAllLayerDeltas`, which runs `encodeRecordFieldDelta(record, layer)` for every layer (`grid-snapshots.ts:75-84`). Those are `grid-chunk-delta-v1` field-level records built on the shared `encodeDelta`.
- It stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` as canonical JSON with a SHA-256 `record_hash` (`grid-snapshots.ts:57-70`).
- The bench codec `computeDirtyChunks` is not used here; `encodeDelta`/`decodeDelta` are the shared primitives and are also used by the field codec.

## Verdict

**PASS for the codec identity.** Persistence writes the field-level delta built on the shared deterministic codec, not the bench dirty-chunk scanner. The redundancy of storing both the full base and the deltas is covered in `07-replay.md`.
