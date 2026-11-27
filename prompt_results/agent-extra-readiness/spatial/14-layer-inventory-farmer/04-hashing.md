# Stage 4 — Hashing

## Question

Change one non-moisture layer: does the cell checksum change, proving the hash covers it?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell addressing and hashing` (lines 15–17) says `[[src/farmbench/engine/spatial/grid.ts#hashCells]]` "folds chunk-ordered cells into a parity digest" and the hoisted `DataView` layout is byte-identical to the per-cell form. The `grid-tick.ts` header (lines 31–36) says `GridSnapshot['checksum']` is "the archive checksum over all rasters". `lat.md/spatial-realism.md#Grid snapshots` (27–29) ties snapshots to phase commits.

## What works

- The checksum is real and order-stable: `hashCells` (`grid.ts:274-314`) FNV-1a-mixes each layer's `Uint32` words in sorted chunk order, with a hoisted `DataView`, and the determinism/burn tests pass.
- **A non-moisture layer mutation does move the checksum.** In probe A, changing `phosphorusKgHa[0] += 25` and `qManagement[0] += 0.5` changed `72709aeb → 420f74e0`; the `get_grid_status` liveGrid reported the new checksum `420f74e0` while moisture stayed at 139.35023231204568. So the checksum is observable through the public tool and covers at least these layer names.
- `refreshChecksum` (`grid-tick.ts:361-368`) and `snapshotGrid` (`io.ts:71-74`) both call `hashCells` over `LAYER_NAMES.map(...)`, so the same digest is used live and in snapshots; `snapshotFieldGrid` round-tripped the same checksum in probe A.

## What is broken or missing for an AI agent

- **The checksum's "all rasters" claim is false.** Every hash call site passes only the 18 `LAYER_NAMES` buffers (`grid-tick.ts:329-332`, `361-365`; `io.ts:71-74`, `122-125`). The live quality accumulators `runningDayQ[channel]` (6 arrays), `tickWeight`, `tickWeightThermal`, `qDay`, `thermalUnweighted` and `thermalCount` are **not hashed**.
- **Probe B proved the blind spot directly.** After a snapshot with `runningDayQ.water[0]=7` and `qDay[0]=0.42`, tampering `runningDayQ.water`, `qDay`, `tickWeight`, or `thermalUnweighted` was **not rejected** (`rejected: false` for all four); tampering a layer (`moistureMm`) was rejected with `RangeError: grid snapshot checksum mismatch`. So a corrupted quality channel survives `restoreFieldGrid`, contradicting "grid state is persisted … so realism replay can restore rasters exactly."
- **One third of the hashed buffers are permanently zero.** The six `q*` names in `LAYER_NAMES` have no writer (stage 2); probe B's 1460-tick year left all six at 0. The checksum therefore spends six of its 18 mixed arrays on dead data while ignoring the six live channel arrays.
- A mid-run agent cannot verify which layers are covered — `get_grid_status` gives a single opaque 8-hex digest with no list of covered names or an integrity status per channel.

## Fix

1. At all four `hashCells` call sites, hash the live set in a fixed order: `LAYER_NAMES` buffers, then `QUALITY_CHANNELS.map(c => runningDayQ[c])`, then `tickWeight`, `tickWeightThermal`, `qDay`, `thermalUnweighted`, `thermalCount`. Bump `GridSnapshot.version` to 2 so old snapshots fail closed on restore.
2. Add `checksumCovers` (ordered name list) to `GridSnapshot` and surface it in `get_grid_status`, so an agent can see which buffers the digest protects.
3. Add seed-1 regression tests that tamper each covered array and assert restore rejects, including the four arrays that currently pass.

## Evidence citations

`src/farmbench/engine/spatial/grid.ts#hashCells:274-314`; `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum:361-368`, `#ensureFieldGrid:329-332`, header lines 31–36; `src/farmbench/engine/spatial/io.ts#snapshotGrid:71-75`, `#restoreGrid:122-128`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:411-448`; `lat.md/spatial-internals.md#Cell addressing and hashing:13-17`; probes `probe.ts#checksum-probe`, `probe2.ts#checksum-scope`.
