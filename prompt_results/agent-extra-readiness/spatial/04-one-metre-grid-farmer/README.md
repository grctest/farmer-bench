# One-metre-grid farmer audit

Lens: a 1 m grid allocates rasters, ticks 1,460 times and degrades visibly past the mask cap.

**Verdict: PARTIAL** (1 High, 2 Medium, 3 Low)

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: grid existence, cell size, ruleset gating |
| [stage-2-geometry.md](stage-2-geometry.md) | `createGridRef` geometry and chunking |
| [stage-3-allocation.md](stage-3-allocation.md) | `allocFieldGrid` live allocation |
| [stage-4-deterministic-addressing.md](stage-4-deterministic-addressing.md) | `cellRngIndex` stability |
| [stage-5-tick-cadence.md](stage-5-tick-cadence.md) | `gridTickEnabled`, `GRID_TICKS_PER_YEAR`, 1,460 ticks |
| [stage-6-coverage-cap.md](stage-6-coverage-cap.md) | `WORK_ORDER_MASK_CELL_CAP` behaviour |
| [stage-7-visible-degradation.md](stage-7-visible-degradation.md) | Is the cap fallback observable? |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`
- `lat.md/simulation.md`
- `lat.md/architecture.md#Rulesets and comparability`
- `src/farmbench/engine/spatial/grid.ts`, `layers.ts`, `grid-tick.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`

## Headline

The 1 m grid is the default and is genuinely allocated and ticked every phase of the year. The mask cap is the weak point: at 1 m a field over ~24.7 acres exceeds `WORK_ORDER_MASK_CELL_CAP`, so the true cell-mask path is unavailable for most fields and the run falls back to permille bands. The fallback is logged through a live effect stream, so it is visible, but the 1 m coverage truth the lens promises is not actually delivered at that scale.
