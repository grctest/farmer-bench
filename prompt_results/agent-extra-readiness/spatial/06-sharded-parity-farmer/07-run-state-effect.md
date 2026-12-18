# Stage 7 — Run-state effect

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync` (`:39-50`) and
  `nightCloseShardedInline` (`:58-96`) read only `NightCloseInput` arrays and return a plain
  `{ value, workers, fallback }`. They import only `kernels.ts` and `shards.ts`; neither imports
  `FarmState`, the dispatcher, the run store, or any system writer. `recombineNightClose`
  (`:137-155`) is a pure arithmetic fold over the partials. Confirmed by reading every statement in
  both functions.
- The kernel layer is likewise pure: `kernels.ts#gridShardSum:27-45`, `#herdShardSum:48-54`,
  `#referenceNightClose:62-78` only read typed arrays and return numbers. No RNG, no `Date`, no
  state mutation.
- The harness calls them on a synthetic input built inside `runPerformanceProfile`
  (`performance.ts:489-508,547-589`); it does not pass a `FarmState`. The timed `grid_night_close`
  sample (`:581-588`) times `nightCloseShardedInline(nightCloseInput)` — a benchmark computation,
  not a settlement step.
- The **live** Night close is a different function: `grid-tick.ts#applyGridTickToState` (`:1570+`)
  calls `closeDayCell` (imported `:61`, called `:1433`) inside the agronomy tick. That path writes
  `state.gridQuality` / `q_day` and is the only close that touches run state. This matches
  `lat.md/validity.md#Performance profile evidence` ("neither close touches run state") and
  `lat.md/spatial-realism#Grid truth`.

## What is broken or missing for an agent

- Because neither parity path touches run state, **no state hash can differ across the two paths**
  — the prompt explicitly says to drop any `stateHash`-across-close-path framing, and the source
  supports that. There is no observable settlement consequence of parity; the verdict is purely a
  benchmark/validity artifact (L3/M3).
- An agent playing a season cannot get a parity result for *its own* grid state through a tool; the
  only runner hook is the advisory notice on a fixed 4-shard synthetic slice of the live grid
  (`grid-tick.ts:1522-1534`).

## How to fix

- No fix needed for purity — it is correct and desirable. If the benchmark wants parity to guard
  live settlement, add a harness case that runs the real `applyGridTickToState` on two cloned
  states and compares `stateHash`, but label that as a *different* guarantee from the existing
  scalar-fold parity.
- Keep the docs' explicit caveat that the parity verdict does not validate the live Night close.

## Evidence

source-verified (full function bodies `pool.ts:39-96,137-155`; `kernels.ts:27-78`;
`performance.ts:489-508,547-589`; live path `grid-tick.ts:1433,1570+`). Runtime not re-probed.
