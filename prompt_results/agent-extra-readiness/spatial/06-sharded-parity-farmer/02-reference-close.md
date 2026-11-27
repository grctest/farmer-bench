# 2 — Reference close

`nightCloseSync` is the `--workers=0` fallback: it delegates the entire value to `referenceNightClose`.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/pool.ts:41-52`: `nightCloseSync(input)` returns `{ value: referenceNightClose(rasters, layers, herd, cellsPerField), workers: 0, fallback: true }`.
- `[SOURCE]` `src/farmbench/engine/spatial/parallel/kernels.ts:60-76`: `referenceNightClose` sums `gridShardSum` over every raster then the herd sum, and divides by `cellsPerField × fields` plus `herdMean/1000`. `checksumScalar` (`:95-97`) rounds to 6 decimals.
- `[PROBE]` On `syntheticNightCloseInput()`'s ramp (1,024 cells, 1 layer, 128 head): `value = 0.8499602575533354`, `workers: 0`, `fallback: true`; `referenceNightClose` on the same arrays returns the identical double; `checksumScalar(value) = 0.84996`; `hashF32(raster0) = 6eefd245`; `hashF32(Float32Array.from([checksumScalar(value)])) = c4b0b29a`.
- `[PROBE]` The input arrays were copied before the call; zero float values changed in either raster or herd afterward.

**Works:** the reference is deterministic, pure, and produces a stable digest. **Broken for an agent:** the digest is not returned by the close result (`NightCloseResult` has only `value/workers/fallback`, `pool.ts:33-37`), so no caller can publish a fingerprint without recomputing it. **Fix:** extend `NightCloseResult` with `digest: string` produced by `hashF32` at the choke point, then have the harness publish it.
