# Stage 6 — Bench codec check

Question: is the snapshot-delta module a bench helper only, not the persistence path?

## What works

- **source-verified** `snapshot-delta.ts` splits into: `computeDirtyChunks` (bench/test-only), `encodeDelta`/`decodeDelta` (the shared low-level codec, called inside the live `encodeChunkSlices`/`decodeFieldDelta`), and the `GridDelta` record (`grid-delta-v1`).
- **source-verified** persistence does not use the `grid-delta-v1` record wrapper: `persistGridSnapshots` uses `grid-chunk-delta-v1` from grid-tick (`encodeRecordFieldDelta`), and replay decodes with `decodeFieldDelta`.
- **source-verified** the bench (`scripts/bench/parallel-bench.ts`, `parallel-workers.ts`) is the only consumer of the pooled/worker path.

## Gaps

- The unit tests for the codec (`tests/unit/parallel-determinism.test.ts`) exercise the bare `grid-delta-v1` record and `computeDirtyChunks`, not the persisted `grid-chunk-delta-v1` path, so the tested codec is the bench wrapper while the persisted one is the field wrapper (built on the same low-level encode/decode).

## Fix

- Add a persisted-path test: encode with `encodeRecordFieldDelta`, write through `persistGridSnapshots`, read with `readLatestGridSnapshots`, decode with `decodeFieldDelta`, and compare to the original raster.
