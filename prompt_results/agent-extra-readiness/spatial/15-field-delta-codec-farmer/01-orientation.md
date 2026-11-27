# Stage 1 — Orientation (seed 1)

**Verdict: PARTIAL.** Snapshot ids, layer names and dirty-chunk ids are visible; checksums and delta payloads are not.

**Doc intent.** `lat.md/persistence-formats.md#Grid snapshots`: records bind to phase commits and `getGridStatus` exposes dirty chunk ids; `lat.md/spatial-realism.md#Grid snapshots`: snapshot/restore round-trips on a fixed cadence.

**Source-verified.** `get_grid_status` is `gridToolEntries` in `src/farmbench/tools/registry/grid.ts:78-184` (registered `tools/registry.ts:43,126`), not `observability.ts`. When a run store is attached (`grid.ts:111-115`) it calls `getGridStatus` (`persistence/grid-snapshots.ts:128-156`), which returns `{ snapshotId, fields:[{fieldId, seed, layer, dirtyChunkIds}] }`. The tool pages rows at 25 (`grid.ts:88-102`) and reports `snapshotId` in the envelope (`:178`). No checksum, layer value or delta bytes are returned. `input-schema-fallbacks.json` includes `get_grid_status`, so the name is dispatchable.

**Runtime-probed.** On the in-memory store: `gridStatus` returned `snapshotId: 1` with 18 layer rows per field, each `dirtyChunkIds: [0]`. A full `bun run farmbench smoke --seed 1` was **not** run (bun absent).

**Agent impact.** An agent can learn "which chunks are dirty at the latest snapshot" but cannot compare a replay checksum against the pre-replay value through tools — the very comparison that would reveal F-15-01.

**Fix.** Add `checksum: gridLiveChecksum(...)`, `recordHash` and per-delta FNV checksums to the tool rows.
