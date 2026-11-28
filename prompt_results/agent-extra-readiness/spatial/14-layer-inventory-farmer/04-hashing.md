# Stage 4 — Hashing

Changing one non-moisture layer must change the cell checksum.

## What works

`hashCells` (`src/farmbench/engine/spatial/grid.ts:291`) is FNV-1a over little-endian Float32 bits of the layers handed to it. Every call site passes `LAYER_NAMES.map(name => layers[name])`: `grid-tick.ts:220` (live checksum), `:419` (alloc), `:452` (Night refresh), `io.ts:72,123` (snapshot/restore). `gridLiveChecksum` (`grid-tick.ts:209-230`) hashes live bytes across all fields in a world, deliberately bypassing the cached nightly checksum.

## What is broken or missing for an AI agent

[runtime-probed] mutating `phosphorusKgHa[7]` changed `hashCells` and `gridLiveChecksum` (`ad65e233→e57658c8`) while `entry.checksum` stayed at the alloc value — confirming full layer coverage of the digest but a stale cached value exposed by tools. `[source-verified]` the digest excludes `runningDayQ`, `tickWeight`, `tickWeightThermal`, `qDay`, dirty bits and thermal arrays, all of which are persisted.

## How to fix it

Extend the digest (or add a second `checksumV2`) over the accumulator/weight/quality/dirty arrays and bump the snapshot record version so legacy records still load; expose `gridLiveChecksum` through `get_grid_status`.

## Evidence

[runtime-probed] harness hashing block above. [source-verified] `grid.ts:291`, `grid-tick.ts:209-230,419,452`, `io.ts:47-74,102-125`.
