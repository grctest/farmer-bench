# 04 — Field delta decode

**Stage question:** does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?

**Outcome: pass on the decoder itself; one restore path skips it.** `decodeFieldDelta` is defensive, non-mutating and byte-exact. However, only the diagnostic `restoreGridSnapshotsForReplay` overlays deltas; session resume (`createSession` with `gridSnapshots`) restores the base rasters only.

## Evidence

### Probe 03 — defensive decode (`runtime-probed`)

Command: `bun /tmp/probe-field-delta.ts` and `bun /tmp/probe-delta2.ts`.

```
DECODE  {"baseMutated":false,"decodedDiffers":false,"cells":161800}
DECODE_BAD_LEN throws: delta base length mismatch
DECODE_BAD_GEOM throws: delta base length mismatch
GEOM_MISMATCH throws: delta chunk geometry mismatch alt 809 200 orig 200 809
CORRUPT throws: delta payload length does not match its chunks
DELTA_EQ_BASE true
```

- `decodeFieldDelta` produced a new `Float32Array` and never mutated the base; for a snapshot whose base is intact, the overlay equals the base byte-for-byte (`DELTA_EQ_BASE true`).
- A grid with the same cell count but a different shape (809×200 vs 200×809) is rejected with `delta chunk geometry mismatch`; a wrong base length is rejected with `delta base length mismatch`; a truncated payload is rejected with `delta payload length does not match its chunks`.

### Probe 04 — replay checksum (`runtime-probed`)

Command: `bun /tmp/probe-field-delta.ts`, `bun /tmp/probe-delta2.ts` (`restoreGridSnapshotsForReplay` after tick 1 and after 2 days).

```
REPLAY_TICK1 {"checksum":"b657016d","live":"b657016d","match":true,"deltaStats":{"F-001":{"layers":18,"chunks":936,"cells":2912400}}}
REPLAY {"checksum":"c0730ab2","liveChecksumBefore":"c0730ab2","match":true,"restored":["F-001"]}
```

### Source trace (`source-verified`)

- `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` checks `kind`, base/grid length, chunk/lens length agreement, `cellsPerChunk` vs `delta.chunkCells`, strictly sorted in-range chunk ids, and per-chunk `chunkCellRange(...).rows * cols === chunkLens[i]`; then `decodeDelta` over the packed vector and copies out of the base.
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta` rejects unsorted ids, verifies payload byte length and FNV checksum, and requires `checksumV2`; it copies the base before overlaying.
- `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` restores the base via `restoreFieldGrid`, then for each persisted layer delta calls `decodeFieldDelta` and `.set(...)`s the result, then `assertRestoredGridChecksum` recomputes `gridSnapshotChecksumV2` over the overlaid layers and compares with `record.checksumV2`.
- **Divergence (F-01):** `src/farmbench/runner/dispatcher.ts#createSession` restores via `for (const {seed, record} of options.gridSnapshots ?? []) restoreFieldGrid(record, seed, gridWorld)` — no `decodeFieldDelta`. `src/farmbench/cli/commands/replay.ts` uses this path for `--resume` (lines ~268, ~377) while using `restoreGridSnapshotsForReplay` only for the `run_replay` report. Because the base rasters are currently full, resume still agrees; if F-02's pruning is ever implemented as documented, resume would silently restore stale cells and the mismatch would be caught only by the diagnostic report.

## Works / broken / fix

- **Works:** byte-exact decode, non-mutating base, strict geometry/ordering/length/checksum validation, checksumV2 overlaid verification in the diagnostic path.
- **Broken (F-01):** `createSession` resume never applies persisted deltas; there is no single shared `restoreGridRecord` used by both paths.
- **Fix:** add `restoreGridRecord(record, seed, world)` that restores the base, overlays each delta, and verifies `checksumV2`; call it from both `createSession` and `restoreGridSnapshotsForReplay`. If the base is intentionally full, delete the dead delta overlay in `restoreGridSnapshotsForReplay` and document that the delta is advisory.

