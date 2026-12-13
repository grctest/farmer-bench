# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

## What the source supports (no probe run)

- The persisted codec (`grid-chunk-delta-v1` over `encodeDelta`) is what `persistGridSnapshots` writes and what CLI replay decodes (`src/farmbench/persistence/grid-snapshots.ts:53-84`, `228-256`; `src/farmbench/cli/commands/replay.ts:344`). Tests exercise it (`tests/unit/engine/grid-tick-wiring.test.ts`, `p1-spatial-realism.test.ts`), but under the batch rules I did not run them.
- The evidence an agent can observe is `get_grid_status`: snapshot id, per-layer delta checksum and dirty chunk ids (`src/farmbench/tools/registry/grid.ts:195-235`), plus archive/live checksums. That is enough to see *which* chunks a layer encoded, not whether the decoded raster equals the unbroken run.
- No settlement path consumes the delta codec; grid quality reaches settlement only through `qDay` (and zoned settlement ignores it). A codec failure would surface as a replay/observability error, not a NAV change.
- Because the base rasters are stored in full, a seeded year cannot distinguish "delta correct" from "delta ignored": both replay identically.

## Verdict

**Partial.** The codec is live and its payload checksum is tested, but a 365-day run provides no evidence that the dirty-chunk delta is sufficient on its own, and the agent cannot trigger a replay comparison from the tool surface.
