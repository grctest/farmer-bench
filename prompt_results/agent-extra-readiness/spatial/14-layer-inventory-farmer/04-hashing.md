# Stage 4 — Hashing

**Verdict: PASS for the 18 layer rasters; the checksum exposed to the agent is stale and the digest excludes accumulators.**

**Doc intent.** `lat.md/spatial-internals.md#Cell addressing and hashing`: `hashCells` folds chunk-ordered cells into a parity digest, FNV-1a over little-endian Float32 bits; `lat.md/spatial-realism.md#Parallel determinism and caching` relies on it for bit-identical sharding.

**Source-verified chain.** `hashCells` (`src/farmbench/engine/spatial/grid.ts:291-333`) hashes only the supplied layer arrays. All call sites pass `LAYER_NAMES.map(name => layers[name])`: allocation (`grid-tick.ts:419-422`), Night refresh (`refreshChecksum`, `:451-458`), live checksum (`gridLiveChecksum`, `:209-230`), snapshot (`io.ts:72-75`) and restore (`:123-126`). A non-moisture layer change therefore flips the digest. `runningDayQ`, `tickWeight`, `tickWeightThermal`, `qDay`, dirty bits and thermal fallback arrays are excluded. M/A/E ticks intentionally do **not** refresh `entry.checksum` (`grid-tick.ts:947-950`) for performance; `gridLiveChecksum` is the live alternative.

**Runtime-probed.** On a 320 m/10 m grid: `hashCells` before `4aa19dc5`, after `phosphorusKgHa[7] += 13` → `df893379` (changed: true). After mutating `phosphorusKgHa[64] += 5` on an allocated entry, `entry.checksum` remained `2b0de751` while `gridLiveChecksum(world)` became `d8475a98`. `snapshotGrid` checksum equalled a fresh `hashCells` of the mutated raster (`checksumEqual: true`).

**Agent impact.** A seed-1 agent watching `get_grid_status` sees the nightly cached checksum, so a mid-phase layer change is invisible there. The live digest exists but is not exposed by any public tool.

**Fix.** Surface `gridLiveChecksum` in `get_grid_status` (see F-14-03) and extend the stored digest to cover accumulators/weights/dirty bits (F-14-04). Keep `hashCells` as the stable layer-digest primitive for shard parity.
