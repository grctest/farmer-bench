# Stage 5 — Persistence

Snapshots must write and restore every layer and channel byte-for-byte.

## What works

`snapshotGrid` (`src/farmbench/engine/spatial/io.ts:47-74`) copies all 18 layer arrays plus weights, six `runningDayQ` arrays, `qDay`, dirty bits and soil bounds, and checksums via `hashCells`. `snapshotFieldGrid` (`grid-tick.ts:1068`) adds thermal fallback arrays; `restoreFieldGrid` (`:1091`) validates lengths and the checksum. `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:35-64`) now writes every layer as a `grid-chunk-delta-v1` (`encodeAllLayerDeltas`, `:67-78`), and replay restores each delta onto the **restored raster** (`:177-182`).

## What is broken or missing for an AI agent

No open defect in persistence or replay. `[runtime-probed]` a full persist → read → replay cycle wrote 18 per-layer deltas, verified the SHA-256 record hash, and preserved a clean chunk cell (`77` before and after) while applying the dirty cell (`91`). The stale claim that replay zeroed clean chunks is resolved.

## How to fix it

Add a permanent regression test with ≥2 chunks and a single dirty chunk asserting numeric equality of every cell after replay (currently only ad-hoc harness evidence).

## Evidence

[source-verified] `io.ts:47-74,102-125`; `grid-snapshots.ts:35-64,67-78,163-187`. [runtime-probed] harness `persisted.deltaLayers=18`, `replay.cleanPreserved=true`. [committed-artifact] fix at `grid-snapshots.ts:178` git blame `d65e9624` (2026-11-28 00:33).
