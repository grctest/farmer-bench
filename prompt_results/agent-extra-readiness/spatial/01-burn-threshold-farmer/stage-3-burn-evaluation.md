# Stage 3: Burn evaluation

Drive `burnFactorsForSoil` with a half-covered, over-rate pass: do per-cell burns fire at the same severity as the scalar path, or get mean-diluted?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Exported (`spatial-nutrients-spray-health.ts:254`). |
| Reachable | Yes | Two live callers: `crop-nutrients.ts:287` (scalar) and `spatial/kernels.ts:155` (grid). |
| Executed | Yes | Called every agronomy tick per dirty cell through `nutrientCellTick`. |
| Effective | Partial | Burn factor is per cell, but the inputs are static rasters; an application does not change them. |
| Observable/recoverable | Partial | Only via `qDayByZone` after Night close. |
| Settled/durable | Yes | `runningDayQ.nutrient` → `qDay` (`grid-tick.ts:839-851`, `969-973`). |
| Repeatable/economical | Yes | Pure function. |

## Per-stage trace

- Tool/schema: fertilizer work order (`fertilize` operation).
- Registration/availability: zone commit path `applyZoneDECommit` (`crop-zone-commit.ts:191`), reached from `scheduler/index.ts:1084,2467`.
- Handler: `applyFertilizerToZones` adds nutrients to `zoneSoils` (`crop-zone-commit.ts:699-709`, `871-886`).
- Engine mutation: grid kernel reads `layers.nitrogenKgHa[cellIndex]` (`grid-tick.ts:738-763`) and calls `nutrientCellTick` → `burnFactorsForSoil` (`kernels.ts:155`).
- Scheduler/Night caller: `applyGridTickToState` at the agronomy tail (`agronomy.ts:2208`).
- Persisted state/invariants: grid rasters live in the run-scoped `GridWorld` store (`grid-tick.ts:289-310`), not in `FarmState`.
- Observation/alert: `nutrientQByZone` goes only to `GridFieldStats` (`grid-tick.ts:1164`); `qDayByZone` reaches `get_grid_status`.
- Ledger/NAV: `qDay` → `gridQualityFactorFor` → harvest yield and zone NAV.
- Source symbol: `spatial-nutrients-spray-health.ts#burnFactorsForSoil`, `spatial/kernels.ts#nutrientCellTick`.
- Evidence class: source-verified.

## Why it is only partial

`ensureFieldGrid` seeds rasters once from `field.soil` and returns the existing entry on later ticks without re-seeding (`grid-tick.ts:415-484`, `allocSoilsForField` at `:335-346`). Fertilizer/manure commits write `zoneSoils` (`crop-zone-commit.ts:871-886`), which no grid code reads. The kernel also computes `uptakeN/P/K` but `updateDirtyChunks` writes back only moisture and the quality accumulators, never the N/P/K layers (`grid-tick.ts:738-765`, `839-859`). The per-cell burn therefore evaluates the allocation-seeded pool for the whole season.
