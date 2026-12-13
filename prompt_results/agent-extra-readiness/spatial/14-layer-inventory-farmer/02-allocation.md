# Stage 2 — Allocation

Question: does grid allocation create a typed array for every name in the layer list, not just moisture?

## What the source shows

`allocFieldGrid` (`src/farmbench/engine/spatial/layers.ts:96-130`):

- `for (const name of LAYER_NAMES) layers[name] = new Float32Array(grid.cells);` — all 18 names get a buffer;
- soil-valued layers are filled (N/P/K, pH, OM, moisture), the rest stay zero;
- `runningDayQ` gets one `Float32Array` per `QUALITY_CHANNELS` entry (6);
- `tickWeight`, `tickWeightThermal` and `qDay` are allocated too.

`LAYER_NAMES` (`layers.ts:39-59`) is the single authoritative list: allocation, seeding, hashing, snapshotting and restore all iterate it (`layers.ts:112`, `io.ts:88-90`, `io.ts:153-159`, `grid.ts:295`).

## Verdict

**PASS.** Every declared layer and channel is allocated; moisture is not special-cased.
