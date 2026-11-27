# Stage 2 — Reference close

## Question

What does `nightCloseSync` produce on a synthetic input, and what is its fingerprint?

## Probe performed

`bun /tmp/opencode/probe-spatial-06/probe.ts` built the same synthetic input as `src/farmbench/validity/performance.ts#syntheticNightCloseInput:308-328` (one 1024-cell raster of `((i%17)+1)/17`, 1 layer, 128-head herd of `300+(i%50)`, `cellsPerField: 1024`, `fieldIds:['field-0']`, `herdId:'herd-0'`) and called `nightCloseSync(input)`.

Observed: `value: 0.8499602575533354`, metadata `{workers: 0, fallback: true}`, `checksumScalar(value): 0.84996`, `hashF32(raster[0]): 6eefd245`. `referenceNightClose(rasters, layers, herd, cellsPerField)` returned the **same** `0.8499602575533354`, confirming `pool.ts#nightCloseSync:41-52` is a thin wrapper over the documented single authority `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose:60-76`.

## What works

- The reference path is genuinely single-threaded and delegates all math to `referenceNightClose` (`pool.ts:43-48`), matching `lat.md/spatial-internals.md#Shards and reference close:23`.
- The arithmetic is a weighted 3-layer cell sum plus herd mean normalised by `cellsPerField*fields` and `herd.length` (`kernels.ts#gridShardSum:32-43`, `#referenceNightClose:66-75`).

## What is broken or missing for an AI agent

- `referenceNightClose` returns a plain `number`, not a digest. The "cell fingerprint" `hashF32` (`kernels.ts#hashF32:83-92`) is a **separate** function that must be called by the caller; neither close path emits one. `lat.md/spatial-internals.md#Shards and reference close:23` describes `hashF32` as hashing results for parity checks, but no production path does so.
- The synthetic input is a deterministic ramp, not a run-derived raster: no field from the `--seed 1` 365-day season reaches this path.

## Fix

1. Have `referenceNightClose` (or `nightCloseSync`) return `{value, hashF32}` so the fingerprint is part of the result rather than an external helper call.
2. Thread a real run's grid (`allocFieldGrid`/`FieldGrid.layers`) into the parity check instead of the hard-coded ramp, so a divergence in real multi-layer rasters is detectable.

## Evidence citations

Probe fields `sync.value`, `sync.meta`, `checksumScalar.sync`, `hashF32.raster0`, `referenceNightClose.value`; `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync:41-52`; `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose:60-76`, `#hashF32:83-92`, `#checksumScalar:95-97`; `src/farmbench/validity/performance.ts#syntheticNightCloseInput:308-328`.
