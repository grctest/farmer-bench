# Stage 7 — Live caller

Find live callers of the layer inventory; are any layers declared but never advanced or read?

## What works

`LAYER_NAMES` has live callers in allocation (`layers.ts:106`, `io.ts:47,102`), hashing (`grid-tick.ts:222,419,454`, `io.ts:74,125`) and memory accounting (`layers.ts:285`). `allocFieldGrid`, `seedSoils`, `hashCells`, `snapshotGrid` and the codecs all have real caller chains. `lat.md` source-symbol links resolve against current source.

## What is broken or missing for an AI agent

`readCell` (`layers.ts:162-174`) is published but has **no** live caller in `src/` or `scripts/` — the only reads are test-side. `cachedFieldRollup` is likewise unwired (see the rollup-cache audit). Twelve rasters are read/written only by allocation, hashing, snapshot and restore — never by a decision-making kernel (stage 3).

## How to fix it

Wire `readCell` into the paginated layer view of `get_grid_status` so the published helper has a live caller and the agent can see per-cell layer values; otherwise mark it bench/test-only in `lat.md/spatial-realism.md#Grid truth`.

## Evidence

[source-verified] repo-wide grep of `src/` and `scripts/`: `readCell` appears only at its definition; layer-use chain listed above.
