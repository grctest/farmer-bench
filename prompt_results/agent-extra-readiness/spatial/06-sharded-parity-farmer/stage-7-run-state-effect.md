# Stage 7 — Run-state effect

Question: determine whether either close path mutates canonical run state at all, or is purely a benchmark computation.

## Source evidence

- `nightCloseSync` (`pool.ts:47-58`) builds and returns `{ value, workers, fallback }`; it takes `readonly` rasters and herd arrays and writes nothing.
- `nightCloseShardedInline` (`pool.ts:66-103`) allocates a local `partials` array and returns `{ value, workers, fallback }`; it does not touch its inputs.
- `recombineNightClose` (`pool.ts:107-131`) is a pure fold over partials.
- `gridShardSum`/`herdShardSum`/`referenceNightClose`/`checksumScalar`/`hashF32` are pure.
- `shardParityNoticeForEntry` (`grid-tick.ts:1085-1130`) only constructs a `NoticeState` from the two results; it does not write rasters or `gridQuality`.
- The real Night close that mutates state is `closeNightChunks`, which zeroes `runningDayQ`, sets `qDay` and clears dirty bits (`grid-tick.ts:1040-1080`).

## Assessment

Both close paths are purely computational. Neither mutates canonical run state; the parity result has no settlement effect. This matches `lat.md/validity.md#Performance profile evidence` ("neither close touches run state").

Runtime behavior: **not re-probed**.
