# Stage 5 — Tick cadence

## Question

Check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`; does a 365-day, four-phase season advance the grid the full 1460 ticks?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (lines 9-11) says four phases/day; `lat.md/core-primitives.md#Calendar` (lines 27-29) fixes 365 days and `TICKS_PER_CROP_YEAR`. `lat.md/spatial-realism.md#Grid snapshots` (line 29) says `GRID_TICKS_PER_YEAR` fixes cadence, and `lat.md/spatial-internals.md#Level of detail` warns downgrades must be visible.

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR:110` is `1460 = 4×365`, matching `DAYS_PER_CROP_YEAR` and the four-phase clock; it is used as the per-tick nutrient-demand denominator (`:468-470`).
- `applyGridTickToState` is genuinely wired into the tick: `src/farmbench/engine/agronomy.ts:1448` calls it at the tail of the Agronomy system, i.e. after the scheduler and before livestock, with the session's `gridWorld`. The engine chain is `runTick` → `createStandardSystems` → agronomy → `applyGridTickToState`.
- `gridTickEnabled` (`grid-tick.ts:217-222`) requires a non-standard ruleset plus a field with both `gridRef` and `zones`; the `--seed 1` persona satisfies this. On `standard`, `applyGridTickToState` returns state by reference (`:679`).
- The 8-phase public-surface probe (`end_phase` × 8) produced exactly one `GridFieldStats` per tick with `phase` labels `morning → afternoon → evening → night → morning …`, `cellM:1`, `161,800` cells, and 52 chunks. M/A/E ticks mutate real rasters: field-mean moisture moved `139.35 → 139.03 → 138.70 mm` over day 1. Night on a fallow field cleared dirty bits (`dirtyClosed:0`) without closing `q_day`, as documented (`grid-tick.ts:751-767`).
- The fixed-seed standard year `bun run farmbench run --seed 1` ended at `steps:1460`, confirming the four-phase clock constant used by the persona.

## What is broken or missing for an AI agent

- **The full 1 m probe did not complete.** 365 `advance_one_day` calls on the 1 m 40-acre field did not finish within the 600 s probe cap; the short probe took `8,431 ms` for 8 ticks (~1.05 s/tick, implying ~25 min for 1460). By contrast the standard no-op year took ~3.2 s. There is no tool-visible tick budget or progress signal that would tell an agent its 1 m season will not fit a normal evaluation window.
- **No cumulative grid-tick counter is exposed.** `lastGridTickStats()` is module-local diagnostics (`grid-tick.ts:162-168`), not in `Observation`, `get_grid_status`, or persisted evidence; an agent cannot answer "how many grid ticks have run?" through the public surface. The only clock it can read is `Observation.tick`, which counts all phases, not grid ticks on a specific field.
- **Checksum is not refreshed on fallow Nights or M/A/E ticks.** `applyGridTickToState` skips `refreshChecksum` for fallow fields (`:751-767`) and explicitly defers it on M/A/E (`:805-808`), so `liveGrid.checksum` stayed `72709aeb` across 8 ticks while moisture changed. Persisted snapshots recompute the digest (`io.ts:71-75`), so this is a live-readout staleness issue, but it is the agent's only "gravity" signal for raster change.

## Fix

1. Add a per-field `gridTicksApplied` counter to the live grid entry, expose it in `get_grid_status` and `Observation.grid`, and assert it reaches `GRID_TICKS_PER_YEAR` at year close for realism runs.
2. Reduce per-tick cost for 1 m fields by processing only genuinely dirty chunks (M/A/E currently mark all 52 chunks whenever it rains or work occurred) or by capping chunks per tick with a visible `tickBudget` field; add a performance budget test for a 1 m 40-acre year.
3. Refresh `entry.checksum` at every Night close (including fallow) or compute it lazily in `get_grid_status` so `liveGrid.checksum` tracks raster state.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR:108-110`, `#applyGridTickToState:673-828`, `#lastGridTickStats:162-168`, `#refreshChecksum:360-368`, `:751-767`, `:805-808`; `src/farmbench/engine/agronomy.ts:1442-1452`; `src/farmbench/engine/clock.ts#SimClock:68-73`; `src/farmbench/engine/calendar.ts#TICKS_PER_CROP_YEAR`; `--seed 1` probe fields `tickCadence`, `season`, and CLI `farmbench run --seed 1` (`steps:1460`).
