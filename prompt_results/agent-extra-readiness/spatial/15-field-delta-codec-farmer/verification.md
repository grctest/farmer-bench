# Verification

## What verified

- The shared deterministic codec `snapshot-delta.ts#encodeDelta`/`#decodeDelta` is used by the live field-delta path (`grid-tick.ts:1487`, `:1581`), not only by the bench script.
- `encodeChunkSlices` packs sorted dirty chunks with per-chunk lengths (`chunkLens`) and feeds one logical chunk to `encodeDelta`.
- `decodeFieldDelta` rejects base-length mismatch, chunk/lens length mismatch, and per-chunk geometry mismatch, and returns a copy (`new Float32Array(base)`) without mutating the base.
- `persistGridSnapshots` writes `grid-chunk-delta-v1` records with per-layer `GridChunkDelta`s.
- Replay is live: `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228`) decodes deltas and `cli/commands/replay.ts:344-377` reports `resumedMatches`.
- `computeDirtyChunks` is used only by `scripts/bench/parallel-bench.ts` (bench-only, as expected); `encodeDelta`/`decodeDelta` are used by both bench and engine.

## What did not verify

- No runtime: no `--seed 1` season, no `bun test`, no bench. Runtime not re-probed.
- Actual wire-size savings: determined analytically (FD-1), not measured.

## rg queries used (scoped to src and scripts)

- `encodeFieldDelta|decodeFieldDelta|encodeRecordFieldDelta|persistGridSnapshots|readLatestGridSnapshots|restoreGridSnapshotsForReplay|snapshotFieldGrid|restoreFieldGrid` in `src/farmbench`
- `computeDirtyChunks|encodeDelta|decodeDelta|snapshot-delta` in `scripts`
- `computeDirtyChunks|encodeDelta|decodeDelta` in `src`
- `encodeFieldDelta|decodeFieldDelta|...` in `tests`

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Shared codec in live path | `grid-tick.ts:1487`, `:1581` | source-verified |
| Geometry validation on decode | `grid-tick.ts:1574-1598` | source-verified |
| Persistence writes deltas | `grid-snapshots.ts:51-55` | source-verified |
| Full base retained | `grid-snapshots.ts:52-55` | source-verified |
| Replay path live | `grid-snapshots.ts:228-267`, `replay.ts:344-377` | source-verified |
| Codec tested | `tests/unit/engine/p1-spatial-realism.test.ts:220-237`, `:633` | committed-artifact |

## Fixed setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.

## Enhancement pass

Re-verified every material claim against current source using `read`/`grep`/`glob` only (no bash, no runtime, no `bun test`, no lat CLI).

- Confirmed: FD-1 (`grid-snapshots.ts:51-55`; comment `grid-tick.ts:1536-1540`), FD-2 (`encodeFieldDelta` at `grid-tick.ts:1518` has no source caller; tests at `grid-tick-wiring.test.ts:438`, `p1-spatial-realism.test.ts:220`).
- Corrected: none.
- New: NEW-01 (`replay.ts:233`, `:249-252`, `:265`, `:274` - resume reports grid checksums but gates on the state hash only).
- Fix assessment: FD-1 needs improvement - zeroing the base while keeping `checksum` fails `restoreGrid`'s legacy checksum (`io.ts:174-180`) before the delta overlay; FD-2 valid.
- Stale references: none found; `restoreGridSnapshotsForReplay` is still at `grid-snapshots.ts:228`, `gridSnapshotStatus` at `:133`, `assertRestoredGridChecksum` at `:163`.
- Not re-probed: the fixed-seed 365-day replay; no dispatcher probe was authorized.

Queries used: `encodeFieldDelta` in `src` and `tests`; `encodeRecordFieldDelta|decodeFieldDelta|restoreGridSnapshotsForReplay` in `src`; `persistGridSnapshots|snapshotSessionGrid` in `persistence/snapshot-storage.ts` and `runner/session-commit.ts`; `restoreGridSnapshotsForReplay|resumedMatches|resumedChecksum|gridReplay` in `cli/commands/replay.ts`; `snapshot-delta|computeDirtyChunks|encodeDelta|decodeDelta` in `scripts/bench/parallel-bench.ts`.

Evidence-class summary: source-verified 3 (2 confirmed + 1 new); committed-artifact 1 (the existing codec tests); runtime-probed 0; historical 0.
