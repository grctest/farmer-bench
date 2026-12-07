# Stage 3: Live tick wiring

Confirm `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes its values into moisture and the running-day channels.

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | n/a | Internal tick. |
| Reachable | Yes | `applyGridTickToState` → `updateDirtyChunks` (`grid-tick.ts:1222`). |
| Executed | Yes | Every dirty chunk on M/A/E. |
| Effective | Yes | `layers.moistureMm[cellIndex] = water.waterMm` (`:718`); running channels written (`:839-851`). |
| Observable/recoverable | Partial | Via `qDay` only. |
| Settled/durable | Yes | `qDay` at Night; layer state in grid world. |
| Repeatable/economical | Yes | Chunk-sorted. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: `updateDirtyChunks` (`:573`).
- Handler: `cellDelta(...)` (`:686-700`) → `cellWeatherInputs(...)` (`:701-706`).
- Engine mutation: moisture (`:718`), running-day quality accumulators (`:839-851`), tick weights (`:852-859`).
- Scheduler/Night caller: agronomy tail (`agronomy.ts:2208`).
- Persisted state/invariants: grid world entry; snapshot codecs (`:1359-1600`).
- Observation/alert: `get_grid_status`.
- Ledger/NAV: quality factor.
- Source symbol: `spatial/grid-tick.ts#updateDirtyChunks`.
- Evidence class: source-verified.

The delta is applied inline, not recomputed elsewhere. Precip feeds `waterCellTick` (`:709-717`); temperature feeds `thermalQuality` and `gddTick` (`:723-772`).
