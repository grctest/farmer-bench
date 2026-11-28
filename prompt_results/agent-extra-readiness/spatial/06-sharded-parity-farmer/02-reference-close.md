# Stage 2 — Reference close

The reference path is `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync:42-53`, which delegates its arithmetic to `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose:60-76`. `[SOURCE]`

## Behavior

- `nightCloseSync` returns `{value: referenceNightClose(...), workers: 0, fallback: true}` (`:43-52`). It is the `--workers=0` fallback described in `lat.md/spatial-realism.md#Parallel determinism and caching:27-29`. `[SOURCE]`
- `referenceNightClose` sums weighted three-layer grid cells (`gridShardSum`, `kernels.ts:32-43`), sums herd weights (`:46-52`), divides the grid sum by `cellsPerField × fields` and the herd sum by head count × 1000 (`:73-75`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`nightCloseSync` on the harness's 1,024-cell synthetic ramp produced `value 0.8499602575533354`, `workers 0`, `fallback true`, `hashF32([value]) = c0b0ac4e`. On a 32-cell ramp the same helper produced `0.7043928671479226`. Neither call changed `stateHash` of a seeded run.

## Works / broken / fix

Works: pure, deterministic, bit-stable on a fixed input. Broken for the parity lens: the reference is only compared against a single-shard path in the published artifact (see stage 4). Fix: thread additional shard counts through the harness — see F1 in [findings-and-fixes.md](findings-and-fixes.md).
