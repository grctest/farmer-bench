# Delta encoding

## Question

Drive `encodeFieldDelta`; are dirty chunks sorted and the payload deterministic across replays? And is the field-level delta used by the persisted record, or only asserted in tests?

## Contracts (docs)

- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — "the tick produces `grid-chunk-delta-v1` via `encodeFieldDelta` or `encodeRecordFieldDelta`, with explicit `chunkLens`".
- [lat.md/spatial-internals.md#Delta encoding](../../../../lat.md/spatial-internals.md) — chunks sorted ascending, clean chunks skipped, deterministic byte records.
- [lat.md/persistence-formats.md#Grid snapshots](../../../../lat.md/persistence-formats.md) — records use `grid-chunk-delta-v1`; layer names sorted before encoding.

## Source

- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (L2126) encodes the live dirty-chunk slices of one layer; `#encodeRecordFieldDelta` (L2149) builds the same record from a persisted `GridSnapshot`; `#decodeFieldDelta` (L2177) applies it and rejects unsorted/out-of-range chunks.
- `src/farmbench/persistence/grid-snapshots.ts#encodeAllLayerDeltas` (called from `persistGridSnapshots`, L40) sorts `Object.keys(record.layers)` and calls `encodeRecordFieldDelta` for each layer. The field-level `encodeFieldDelta` has **no production caller** — `rg` finds only its declaration plus tests (`tests/unit/engine/grid-tick-wiring.test.ts`, `p1-spatial-realism.test.ts`, `grid-audit-fixes.test.ts`).

## Fixed-seed probe

`probes/probe-03-delta.seed1.ts` (output `probe-03-delta.seed1.out`), `seed = "1"`, at tick 1 (dirty chunks present) and tick 4 (night close):

| Check | Result |
|---|---|
| `kind` | `grid-chunk-delta-v1` |
| dirty chunks at tick 1 | 52 of 52, strictly ascending |
| deterministic within a run | true (`canonicalStringify` equality) |
| deterministic across an independent seed-1 replay | true |
| `decodeFieldDelta` reproduces the live `moistureMm` raster | true (cell-for-cell) |
| layer deltas produced per record | 18 (one per `LAYER_NAMES`) |
| after Night close (tick 4) | dirty bits cleared, delta has 0 chunks (all clean chunks skipped) |

## What works

- The persisted wire codec (`encodeRecordFieldDelta`) is deterministic, sorted, skips clean chunks, and round-trips through `decodeFieldDelta`.
- `persistGridSnapshots` does use the record-level delta for every layer, so persisted records truly carry `grid-chunk-delta-v1` plus retained base rasters for clean chunks.

## What is broken or missing

- **Zero-caller published helper (F-05).** `encodeFieldDelta` is cited by the docs as the producer of the persisted wire format, but the live path uses `encodeRecordFieldDelta`; nothing in `src/` calls `encodeFieldDelta`. It is a test-only seam.
  Fix: either wire `encodeFieldDelta` into a live seam (e.g. `get_grid_status` delta export or a replay helper) or annotate it as test-only and correct the doc references in `lat.md/spatial-realism.md` and `lat.md/spatial-internals.md`.
- Minor: layers are sorted by `persistGridSnapshots` (`Object.keys(record.layers).sort()`), not by `encodeAllLayerDeltas`'s input order; both are deterministic, but the doc phrase "layer names are sorted before encoding" only holds at the `persistGridSnapshots` level.
