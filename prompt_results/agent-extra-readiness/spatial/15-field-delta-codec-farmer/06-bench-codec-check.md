# Stage 6 — Bench codec check

Question: confirm the snapshot-delta module is a bench helper only, not the persistence path.

## What the source shows

- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts` exports `computeDirtyChunks`, `encodeDelta`, `decodeDelta` and the `GridDelta` record.
- `computeDirtyChunks` is referenced only by `scripts/bench/parallel-bench.ts:198-203` and tests.
- `encodeDelta`/`decodeDelta` are **not** bench-only: they are the shared primitives imported by the live field codec (`src/farmbench/engine/spatial/grid-tick.ts:125-126`, used at `1568-1583` and `1664-1705`), and thus by persistence (`persistence/grid-snapshots.ts:75-84`).

So the module is a mix: one bench-only scanner and two shared codec primitives that the live path depends on.

## Verdict

**PASS with a naming caveat.** The bench-specific piece is `computeDirtyChunks`; the codec itself is live. Treating the whole module as "bench helper" would be wrong, and its file header ("Snapshot delta + compression for grids (parallel execution)") understates its production role.
