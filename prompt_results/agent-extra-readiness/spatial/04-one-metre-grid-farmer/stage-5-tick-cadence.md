# Stage 5: Tick cadence

Check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`: does a 365-day, four-phase season advance the grid the full 1460 ticks?

Verdict: **Functional (source-verified) for cadence; mutation is partial.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `gridTickEnabled` (`grid-tick.ts:328`), `GRID_TICKS_PER_YEAR` (`:143`). |
| Reachable | Yes | `applyGridTickToState` (`:1056`) from `agronomy.ts:2208`. |
| Executed | Yes | Every phase. |
| Effective | Partial | Runs 1,460 times; moisture is written each dirty tick, nutrient layers are not. |
| Observable/recoverable | Yes | `get_grid_status` dirty counts, `lastNightClosed`. |
| Settled/durable | Yes | Night close persists `qDay`. |
| Repeatable/economical | Yes | Dirty-chunk work only. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: `applyGridTickToState`.
- Handler: M/A/E `updateDirtyChunks`; Night `closeNightChunks` (`:1134-1185`).
- Engine mutation: moisture (`:718`), running-day quality (`:839-851`); N/P/K uptake discarded (`:740-765`).
- Scheduler/Night caller: agronomy tail, after scheduler and before livestock.
- Persisted state/invariants: `GridWorld` store + `gridQuality`.
- Observation/alert: `get_grid_status`.
- Ledger/NAV: `qDay`.
- Source symbol: `spatial/grid-tick.ts#GRID_TICKS_PER_YEAR`, `#applyGridTickToState`.
- Evidence class: source-verified.

`GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 4 × 365 = 1460` (`:143`, `core/calendar.ts`). The tick is invoked on every phase, so the cadence is exactly 1,460 per crop year. `gridTickEnabled` returns true for the opening farm because every opening field carries `gridRef` and `zones` (`scenario.ts:724-745`). It does **not** check the ruleset, despite `spatial-realism.md:5` saying it returns false for `standard`.
