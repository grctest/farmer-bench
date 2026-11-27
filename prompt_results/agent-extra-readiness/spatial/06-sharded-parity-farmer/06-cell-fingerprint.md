# 6 — Cell fingerprint

`hashF32` is a deterministic raster fingerprint, but neither close path returns one and the harness does not publish one.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/kernels.ts:78-92`: `hashF32` is FNV-1a over little-endian Float32 bits with a shared 4-byte scratch (`F32_SCRATCH`/`F32_VIEW`), returning an 8-digit hex string. `checksumScalar` (`:95-97`) separately rounds a scalar to 6 decimals.
- `[PROBE]` `hashF32(raster0) = 6eefd245`; `hashF32(Float32Array.from([checksumScalar(sync.value)])) = c4b0b29a`; sharded and reference paths yield the same scalar digest because their values are identical. No hashing occurs inside either close call — the probe had to hash the outputs itself.
- `[SOURCE]` `hashF32` live callers are only `scripts/bench/parallel-bench.ts:185,248`; repo-wide grep finds no caller in `src/`. The prompt's `src/farmbench/engine/spatial/io.ts#benchNightClose` helper, which `lat.md/engine-support.md` used to name as the spatial digest bench, **does not exist** in current `io.ts` (exports: `GridSnapshot`, `snapshotGrid`, `restoreGrid`, `headlandMask`, `workedMean`).
- `[SOURCE]` The live grid checksum is a different function: `gridLiveChecksum` (`grid-tick.ts:209-230`) hashes live rasters via `hashCells` (`grid.ts`), not `hashF32`.

**Works:** the fingerprint primitive is stable and byte-deterministic. **Broken for an agent:** the parity digest is invisible in any published artifact, and a prompt-named helper is stale. **Fix:** return `hashF32`/`hashCells` digests from the close result and publish them in `PerformanceSample.parity`; update `lat.md/engine-support.md` to drop the removed `benchNightClose` reference.
