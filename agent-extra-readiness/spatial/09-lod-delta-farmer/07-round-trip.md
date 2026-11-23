# Stage 7 — Round-trip

## Question

Restore from the delta: does the coarsened grid replay bit-identically to the pre-delay state?

## Intended contract (docs)

`lat.md/spatial-internals.md#Delta encoding:35` says `decodeDelta` "restores a delta deterministically." `grid-tick.ts#decodeFieldDelta:1037-1069` promises a grid-chunk delta can be applied to a base without mutating it, with geometry and checksum checks. `lat.md/spatial-realism.md#Grid snapshots:25-29` says snapshots "persist beside farm state so realism replay can restore rasters exactly." `lat.md/persistence-formats.md#Grid snapshots:33-35` promises `readLatestGridSnapshots` restores the newest record.

## What works

- The linear round-trip is exact: probe `decodeDelta(prev, encodeDelta(curr, dirty, 10))` produced `bitIdentical: true`, `cleanChunksUntouched: true`, and a tampered checksum was rejected with `RangeError: delta checksum mismatch`. `decodeDelta` clones the base (`new Float32Array(base)`) and writes only dirty chunk slices (`snapshot-delta.ts:99-123`), so a coarsened raster with clean-by-reference chunks can be reconstructed exactly.
- The **snapshot** round-trip (as distinct from the delta) is used on a live path: `restoreFieldGrid` is called at `dispatcher.ts:384` when a session is created with `gridSnapshots`, and the field-level `decodeFieldDelta` checks base length, chunk-lens alignment, geometry, and checksum before writing (`grid-tick.ts:1043-1066`).

## What is broken or missing for an AI agent

- **No production caller supplies the restore seam.** `SessionOptions.gridSnapshots` is applied at `dispatcher.ts#createSession:384`, but no production caller passes it (see audit 08 F1); `season/attempt.ts:421` omits it, as do CLI/scripted/play callers. So a delayed agent cannot stop, read the newest record, and replay through the public surface — the round-trip only works when the audit wires it by hand.
- **`decodeFieldDelta` is unreachable in production** (caller matrix): only `tests/unit/engine/grid-tick-wiring.test.ts:434` calls it, and its encoder partner throws (stage 6), so no coarsened delta can be produced to feed it.
- **Coarsened state is not what gets persisted for replay.** At a downgrade the live raster has `cellM 5` while `field.gridRef.cellM` stays `1` (stage 1/4). A replay that trusts the canonical `gridRef` rather than the snapshot's embedded grid geometry would rebuild at the wrong resolution; `restoreFieldGrid` uses `field.grid.cellM` from the record (`grid-tick.ts:964`), so correctness depends on the snapshot, not on state the agent can see.

## Fix

1. Wire replay end-to-end: add a `replay_from_grid_snapshot` dispatcher tool (or `--restore-grid` on `farmbench replay`) that calls `RunStore.readLatestGridSnapshots` and builds a session with `{gridSnapshots}`, then expose the restored checksum in the result.
2. After fixing `encodeFieldDelta` (stage 6), have `restoreFieldGrid` optionally apply a delta when one is present, with a regression test that a coarsened `cellM 5` grid replays bit-identically to the pre-delay raster and reports the enforced cellM.
3. Persist the enforced `cellM` into the snapshot record and the agent-visible `gridRef`, so replay cannot silently pick the requested resolution over the coarsened one.

## Evidence citations

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta:94-124`; `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta:1038-1069`, `#restoreFieldGrid:937-976`; `src/farmbench/runner/dispatcher.ts:39,384`; `--seed 1` probe `s09-delta-codec.json` (`roundTrip`) plus `agent-extra-readiness/spatial/08-grid-snapshot-replay-farmer/findings-and-fixes.md` F1 for the caller-matrix cross-check.
