# 06 — Bench codec check

**Stage question:** confirm the snapshot-delta module is a bench helper only, not the persistence path.

**Outcome: partially contradicted — the `snapshot-delta` module is *shared*, and its `encodeDelta`/`decodeDelta` are live inside the field-delta path; it is not a bench-only path, and the persistence path does not bypass it.** The suspicion that "replay uses one codec while tests exercise the other" is **false**: both the persisted field delta and its replay use the shared `encodeDelta`/`decodeDelta`, wrapped by `encodeFieldDelta`-shaped `grid-chunk-delta-v1` records.

## Evidence (`source-verified`)

`rg -n "encodeDelta|decodeDelta|computeDirtyChunks|snapshot-delta" src/ tests/ scripts/`:

| Caller | Module | Live? |
|---|---|---|
| `src/farmbench/engine/spatial/grid-tick.ts` (`encodeChunkSlices`, `decodeFieldDelta`) | `snapshot-delta.ts#encodeDelta`, `#decodeDelta` | **yes** — reached from `persistGridSnapshots` and `restoreGridSnapshotsForReplay` |
| `scripts/bench/parallel-bench.ts` | `#computeDirtyChunks`, `#encodeDelta`, `#decodeDelta` | bench use |
| `tests/unit/parallel-determinism.test.ts`, `tests/unit/engine/grid-audit-fixes.test.ts` | all three | test use |
| `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks` | — | **no live caller in `src/`** (tests/bench only); live dirty state is `DirtyChunks` |

- `snapshot-delta.ts` is a generic float-vector delta codec: `encodeDelta(curr, dirtyChunks, chunkCells)` returns a `grid-delta-v1` record (`payloadB64`, FNV `checksum`, `checksumV2`). It is not, by itself, the persisted record.
- The persisted record is the outer `grid-chunk-delta-v1` (`grid-tick.ts#encodeRecordFieldDelta`) that carries per-chunk `chunkLens` and embeds the `grid-delta-v1` payload for the packed dirty slices. Its restoration (`grid-tick.ts#decodeFieldDelta`) calls `decodeDelta`.
- The persistence layer never calls `encodeDelta` directly; it always goes through the field wrapper. So the two codecs are layered (wrapper → shared payload codec), not parallel competing implementations.
- `computeDirtyChunks` is the one bench-only helper: for live tick state the dirty set is the `DirtyChunks` bitset populated by `applyGridTickToState`, never diffed with `computeDirtyChunks`.

## Works / broken / fix

- **Works:** one deterministic byte codec (`snapshot-delta.ts`) is reused by both persistence and replay; there is no split-brain codec.
- **Dead helper (F-06 / verification):** `computeDirtyChunks` has no live `src/` caller — it is a bench/test utility only.
- **Fix:** rename/document `snapshot-delta.ts` as the shared payload codec (not a bench module) and mark `computeDirtyChunks` test/bench-only, or wire it if incremental diffs are intended. No persistence change needed.

