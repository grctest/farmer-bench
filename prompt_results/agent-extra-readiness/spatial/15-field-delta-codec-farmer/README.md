# Field-delta-codec farmer

Lens: the live `GridChunkDelta` replay codec is what persistence uses, not the bench snapshot-delta codec.

## Overall verdict

**Partially functional.** The codec chain is genuinely shared: persistence encodes with `encodeRecordFieldDelta` -> `encodeChunkSlices` -> `encodeDelta`, and replay decodes with `decodeFieldDelta` -> `decodeDelta`; `decodeFieldDelta` validates geometry and `decodeDelta` verifies the FNV checksum before overlaying onto a copy. The `snapshot-delta` module is therefore not a bench-only path. The gap is that the persisted record still stores the **full base raster** for every layer *and* the per-layer deltas, so the delta adds bytes instead of removing them and replay re-applies values the base already has; the live-world `encodeFieldDelta` entry point also has no production caller.

## Technical vs economic result

- Technical: deterministic encode/decode round-trip works and is wired to persistence/replay; wire format is redundant.
- Economic: not assessed. Fixed-seed 365-day replay was **not re-probed**.

## Fixed evidence setup

seed 42, `realism_v1`, standard diversified farm, 365 days. Runtime not re-probed.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](./stage-1-orientation.md) | Snapshot ids/layers/dirty chunks/checksums exposed |
| 2 | [stage-2-dirty-chunks.md](./stage-2-dirty-chunks.md) | Dirty bits drive encoded chunks |
| 3 | [stage-3-encode.md](./stage-3-encode.md) | Sorted chunks, explicit chunkLens, deterministic payload |
| 4 | [stage-4-decode.md](./stage-4-decode.md) | Base not mutated; geometry rejected |
| 5 | [stage-5-persistence-call.md](./stage-5-persistence-call.md) | Persistence writes field-level delta records |
| 6 | [stage-6-bench-codec.md](./stage-6-bench-codec.md) | snapshot-delta is shared, not bench-only |
| 7 | [stage-7-replay.md](./stage-7-replay.md) | Replay path live and compares checksums |
| 8 | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Round-trip tested; year run not re-probed |
| - | [findings-and-fixes.md](./findings-and-fixes.md) | 0 Critical / 0 High / 1 Medium / 1 Low |
| - | [verification.md](./verification.md) | Checked / not checked / queries |

## Design docs read

`lat.md/spatial-realism.md#Grid snapshots`; `lat.md/spatial-internals.md#Delta encoding`, `#Grid IO`; root `README.md`.
