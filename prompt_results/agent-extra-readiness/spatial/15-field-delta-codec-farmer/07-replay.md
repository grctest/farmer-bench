# Stage 7 — Replay

**Verdict: FAIL.** Replaying from the persisted record produces rasters that differ from the uninterrupted run: clean chunks are zeroed.

**Doc intent.** `lat.md/spatial-realism.md#Grid snapshots`: "Grid state is persisted beside farm state so realism replay can restore rasters exactly"; `lat.md/persistence-formats.md#Grid snapshots`: replay rebuilds rasters through `restoreFieldGrid` plus `decodeFieldDelta`.

**Source-verified chain.** `restoreGridSnapshotsForReplay` (`src/farmbench/persistence/grid-snapshots.ts:163-187`) builds a fresh world (`:171`), calls `restoreFieldGrid` for each record (`:174`) — which restores the complete `record.layers` into the live rasters (`io.ts:102-108`) — then loops the persisted deltas (`:176-183`) and overwrites each layer with `decodeFieldDelta(new Float32Array(entry.field.grid.cells), …, delta)`. Because the delta contains only dirty chunks, every clean cell is zero. `gridLiveChecksum(world)` (`:186`) is then computed over the corrupted rasters, so the mismatch is at least detectable offline — but no dispatcher/tool exposes it to the agent (F-15-04). The CLI replay route is `src/farmbench/cli/commands/replay.ts:104`, which calls this helper.

**Runtime-probed.** With a 4-chunk grid, all phosphorus cells 77, only chunk 0 dirty: committed snapshot cell 64 = 77; after `persistGridSnapshots` → `restoreGridSnapshotsForReplay`, `gridEntryFor(...).field.layers.phosphorusKgHa[64] = 0`. `decodeFieldDelta` with the full raster as base returned 77, isolating the defect to the zero base. A real 365-day stop/replay was **not** run (bun absent) — no terminal `stateHash` comparison is claimed.

**Agent impact.** A mid-season stop/replay changes N/P/K/pH/moisture values without error; a profit-maximizing agent would plan from a corrupted field. This is the central failure of the lens.

**Fix.** Pass `entry.field.layers[delta.layer]` as the decode base (F-15-01) and add a multi-chunk persistence round-trip test.
