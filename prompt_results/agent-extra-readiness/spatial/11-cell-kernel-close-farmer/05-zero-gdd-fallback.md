# Stage 5 — Zero-GDD fallback

## Question

Freeze a March day (no GDD): does `q_day` stay finite via the unweighted thermal sum/count instead of collapsing to zero?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) promises "a zero-GDD fallback to the unweighted thermal mean"; the kernel comment (`kernels.ts:233-238`) explains that the GDD-weighted thermal sum is ~0 on such a day, so `thermalUnweighted`/`thermalCount` ride alongside for exactly that case. `GridFieldEntry` carries the two arrays (`grid-tick.ts:134-140`), and `GridTickSnapshot` persists them (`902-926`) so a restored run keeps the behavior.

## What works

- The pure kernel does exactly what the docs say. Probe B accumulated four zero-GDD samples with `thermalQuality: 0.8`: `running.thermal = 0`, `thermalUnweighted = 3.2`, `weight.thermal = 0`, `thermalCount = 4`; `closeDayCell` returned **0.956352499790037** (thermal mean `3.2/4 = 0.8`) and `Number.isFinite === true`. Removing the fallback arrays (`thermalUnweighted: 0, thermalCount: 0`) produced **0** — the collapse the fallback is designed to prevent.
- `closeDayCell` guards the channel with `thermalW > 1e-9 ? sum/thermalW : thermalCount > 0 ? thermalUnweighted/thermalCount : 0` (`kernels.ts:291-297`), so the branch is real.
- Snapshot/restore round-trips the arrays (`snapshotFieldGrid:914-927`, `restoreFieldGrid:937-975`) and rejects mis-sized arrays (`952-957`).

## What is broken or missing for an AI agent

- **The fallback is unreachable as documented in a live seeded run.** `updateDirtyChunks` hard-codes `thermalQuality: 1` (`grid-tick.ts:500`), so even a zero-GDD day has an unweighted thermal mean of exactly 1; there is no thermal signal to recover. Probe E's seed-1 cellM 1 season closed nights at `fieldQDay 1` uniformly.
- **At the default cellM 10 the fallback is destroyed before it can run.** The per-tick reallocation (F1) zeroes `thermalUnweighted`/`thermalCount`; the Night close sees `thermalCount = 0` and all other sums 0 and emits `q_day = 0` (probe C). A frozen March day in the actual public session therefore collapses to zero — the opposite of the documented guarantee.
- **Legacy snapshots silently degrade.** `restoreFieldGrid:944-951` substitutes zero arrays for records lacking them, with a comment admitting the close "degrades to 0 on zero-GDD days" for those records. No warning reaches the agent.
- No tool surfaces the thermal channel mean, the GDD weight or the fallback branch, so an agent cannot diagnose a zero `q_day`.

## Fix

1. Apply the geometry fix (F1) so the unweighted arrays survive M/A/E into Night.
2. Feed a real per-cell thermal sample (`gddTick`-derived sufficiency rather than constant 1) into `accumulateQualityTick` at `grid-tick.ts:497-505`; add a frozen-March regression probe that stages `gddTick = 0`, `thermalQuality = 0.8` through the **live** `applyGridTickToState` path and asserts `0 < qDay < 1`.
3. Emit a `GRID_ZERO_GDD_FALLBACK` notice/warning when the fallback branch is actually taken, and include `thermalMean`, `thermalWeight` and `thermalCount` in `GridFieldStats`/`get_grid_status`.

## Evidence citations

`src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239-260`, `#closeDayCell:270-302` (fallback `291-297`); `src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:134-140`, `#updateDirtyChunks:497-505`, `#closeNightChunks:617-639`, `#snapshotFieldGrid:914-927`, `#restoreFieldGrid:937-975`; `--seed 1` probe B fields `zeroGddAccumulation`, `zeroGddClose`; probe C `chronicle[3].entry` (all accumulators zero, `qDaySample [0,0,0]`); probe F `distinctFieldQDay [0,1]`.
