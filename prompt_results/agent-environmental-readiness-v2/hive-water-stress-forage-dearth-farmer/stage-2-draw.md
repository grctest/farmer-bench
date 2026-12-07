# Stage 2 - Draw

Does `consumeColonyWater` debit the documented litres per tick from persisted colony state?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `consumeColonyWater` and `COLONY_WATER_L_PER_TICK` are exported. |
| Reachable | Yes | Called in the live apiary tick. |
| Executed | Source-verified | `src/farmbench/engine/bees.ts:1209-1211`. |
| Effective | Yes | The returned reserve is written back to the colony before `updateColony`. |
| Observable/recoverable | Yes | Observation reads the persisted reserve; `manage_bees action=water` refills. |
| Settled/durable | Yes | `waterL` is persisted on `ApiaryState.colony`. |
| Repeatable/economical | Yes | Four phase ticks per day draw four litres. |

## Per-stage trace

- **Tool/schema:** no direct draw tool; the apiary tick owns it.
- **Registration/availability:** `createApiarySystem` runs in the canonical system set (`src/farmbench/engine/bees.ts:971`).
- **Handler:** `consumeColonyWater` (`src/farmbench/engine/bees.ts:119`).
- **Engine mutation:** `drawn = min(max(0, reserve), 1)`; the caller writes `waterL: water.waterL` into the colony passed to `updateColony` (`src/farmbench/engine/bees.ts:1209-1211`).
- **Scheduler/Night caller:** apiary tick system, every phase.
- **Persisted state/invariants:** reserve is a non-negative number on the colony seam; the implicit default is 4 L when unrecorded (`src/farmbench/engine/bees.ts:74-75`, `120`).
- **Observation/alert:** `colonyWaterObservation` projects the reserve; a reserve under 1 L raises the water alert.
- **Ledger/NAV:** draw itself posts nothing; refill posts utilities/cash.
- **Source symbols:** `consumeColonyWater`; `COLONY_WATER_L_PER_TICK`; `COLONY_WATER_DEFAULT_L`.
- **Evidence class:** source-verified.

## What works

The draw is not a display-only seam. Each tick reduces the persisted reserve by one litre, and the reduced value is what the next observation and the next tick read.
