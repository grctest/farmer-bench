# Stage 3 — Bounded coarsening

`src/farmbench/engine/spatial/parallel/lod.ts#decideLOD:83-117` walks the fixed ladder `[1,5,10]` (`:91`) starting at the requested resolution (`:92-94`), picking the finest size whose estimate fits `maxGridMB` (`:101-104`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

| base1mCells | requested | chosen cellM | estCells | degraded | warning |
|---|---|---|---|---|---|
| 161,800 | 1 | 1 | 161,800 | false | null |
| 10,000,000 | 1 | 5 | 400,000 | true | non-null |
| 200,000,000 | 1 | 10 | 2,000,000 | true | non-null |

Even a still-over-budget 10 m decision is accepted with a warning (`:103` — `cellM === 10` short-circuits the fit check), never refused. The ladder never jumps to an unsupported resolution.

## Verdict

PASS — coarsening is bounded to `1 → 5 → 10` and every degraded decision carries a non-null warning, matching `lat.md/spatial-internals.md#Level of detail:35-37`.
