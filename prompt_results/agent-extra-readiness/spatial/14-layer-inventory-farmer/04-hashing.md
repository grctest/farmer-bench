# Stage 4 — Hashing

Question: change one non-moisture layer; does the cell checksum change, proving the hash covers it?

## What the source shows

- `hashCells(grid, layers, chunkIds?)` folds Float32 words in chunk order over every passed layer (`src/farmbench/engine/spatial/grid.ts:295-345`). Any changed bit in any covered layer changes the digest.
- `refreshChecksum` passes `LAYER_NAMES.map(name => field.layers[name])` — all 18 layers (`src/farmbench/engine/spatial/grid-tick.ts:523-530`). So a change to `nitrogenKgHa`, `ph`, `damage01`, etc. changes the archive checksum.
- `gridLiveChecksum` additionally hashes `tickWeight`, `tickWeightThermal`, all six `runningDayQ` channels and `qDay` (`grid-tick.ts:253-285`).
- `gridSnapshotChecksumV2` folds every persisted array including non-raster state (`src/farmbench/engine/spatial/io.ts:73-81`).
- Can the agent change a non-moisture layer? Yes indirectly: nutrient uptake debits N/P/K every dirty tick (`grid-tick.ts:800-820`), compaction mirrors field compaction (`grid-tick.ts:745`), spray damage accumulates (`grid-tick.ts:840-850`).

## Verdict

**PASS.** The hash covers the full layer list (and v2 covers everything persisted). The weaker point is that the agent cannot read individual layers to confirm what changed (see `01-orientation.md`).
