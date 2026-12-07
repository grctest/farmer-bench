# Stage 4: Thermal and hail

Does the temp delta feed GDD/thermal quality and does the swath value debit physical quality?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | n/a | Kernel internals. |
| Reachable | Yes | `updateDirtyChunks`. |
| Executed | Yes | Per dirty cell. |
| Effective | Partial | Temp delta changes `thermalQuality` and the per-tick `gddTick`; the GDD layer itself is only advanced under the reserved-kernel seam. |
| Observable/recoverable | Partial | Through `qDay`. |
| Settled/durable | Partial | Thermal accumulators persisted; `gddAccum` only with reserved kernels. |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: `accumulateQualityTick` (`kernels.ts:240`).
- Handler: `cellInputs.tMaxC` used in `heatStressFactor` (`grid-tick.ts:723-730`); `gddTick` from `(tMin+tMax)/2 - base` (`:766-772`).
- Engine mutation: running thermal (`:843-844`), tick weights (`:854-857`), thermal fallback arrays (`:856-859`).
- Scheduler/Night caller: `closeNightChunks`.
- Persisted state/invariants: `tickWeightThermal`, `thermalUnweighted`, `thermalCount`.
- Observation/alert: none.
- Ledger/NAV: through `qDay`.
- Source symbol: `spatial/grid-tick.ts#updateDirtyChunks`.
- Evidence class: source-verified.

The temperature delta does feed thermal quality. However `gddTick` only weights the quality sample; it is not added to the crop stand's `gddAccrued` (crop development uses field-level weather in agronomy). The `gddAccum` raster is written only when `enableReservedKernels` is set (`:807-875`). So per-cell temperature does not change crop phenology.
