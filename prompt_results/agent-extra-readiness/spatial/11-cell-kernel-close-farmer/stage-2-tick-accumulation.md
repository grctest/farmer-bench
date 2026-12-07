# Stage 2 — Tick accumulation

Do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?

**Verdict: Functional.** `accumulateQualityTick` adds all six channels, plus the unweighted
thermal sum and sample count, into per-cell running accumulators in dirty chunks.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `accumulateQualityTick` (`kernels.ts:240-261`). |
| Reachable | Live from `updateDirtyChunks` (`grid-tick.ts:798-806`). |
| Executed | Every dirty cell on M/A/E ticks. |
| Effective | Six channels + `thermalUnweighted` + `thermalCount`; `plain` weight +1, thermal weight +GDD. |
| Observable | Nutrient means per zone (diagnostic). |
| Settled | `entry.field.runningDayQ.*`, `tickWeight*`, `entry.thermalUnweighted`, `entry.thermalCount` (`grid-tick.ts:839-859`). |
| Repeatable | Pure per cell. |

## Stage trace

- **Tool/schema:** none (engine).
- **Registration/availability:** agronomy grid tail.
- **Handler:** `updateDirtyChunks` → `accumulateQualityTick`.
- **Engine mutation:** per-cell accumulators.
- **Scheduler/Night caller:** Night reads and zeroes them.
- **Persisted state/invariants:** arrays are part of `FieldGrid`; thermal arrays entry-local and
  snapshotted (`grid-tick.ts:1359-1386`).
- **Observation/alert:** via rollup at Night.
- **Ledger/NAV:** via q_day.
- **Source symbols:** `kernels.ts#accumulateQualityTick`, `grid-tick.ts#updateDirtyChunks`.
- **Evidence class:** source-verified.
