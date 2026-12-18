# Stage 5 — Tick cadence

**Question:** check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`; does a 365-day, four-phase season advance
the grid the full 1460 ticks?

## What works (source-verified)

- `src/farmbench/core/calendar.ts` pins `DAYS_PER_CROP_YEAR = 365` (:6), `PHASES_PER_DAY = 4` (:10), and
  `TICKS_PER_CROP_YEAR = 1460` (:14). `src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR`
  (:115) aliases it, and uses it as the per-tick nutrient demand slice (:1076, :1089–1090). This matches
  `lat.md/simulation.md#Absolute day and horizons` and `lat.md/spatial-realism.md#Grid truth`.
- **Wiring chain:** `runner/phase-controller#endPhase` → `facade#endPhase` → `tick#runTick`
  (`tick.ts:83–120`: advances clock first, then `system.run(current, ctx)` for every system at :102–104)
  → `systems#createStandardSystems` agronomy slot (`systems.ts:175–181` passes the session `gridWorld`)
  → `agronomy.ts:2261` calls `applyGridTickToState(withInventory, seed, context.completedClock, { world:
  options.gridWorld })`. `gridTickEnabled(state)` is checked at `grid-tick.ts:1581` and is true for the
  canonical opening (gridRef + zones).
- **Per-phase kernel:** `applyGridTickToState` (:1692–1788 for Night, :1789–1849 for M/A/E) runs the
  water/ET/GDD/nutrient slice over the union of dirty sources on *every* phase including Night, marks dirty
  chunks from worked orders/rain/hail (:1792–1815), applies zone-commit deltas (:1818–1830), and closes
  `q_day` at Night (:1714–1740). This is the "Night is a real fourth slice" contract in
  `lat.md/spatial-internals.md#Cell kernels` and `lat.md/spatial-realism.md#Grid truth`.
- The returned state carries `gridQuality` (:1861–1863) into the next system, so raster effects are not
  notice-only. `lastStats` records `phase`, `cells`, `dirtyBefore/Closed`, `checksum`, `qDayByZone`
  (:1741–1754), exposed via `get_grid_status.lod`.

## What is broken / missing for an AI agent

- **No code counts or enforces "1460 grid ticks."** `GRID_TICKS_PER_YEAR` is only a demand divisor
  (grep: 4 references total — definition + 3 divisors). The cadence emerges from `runTick` being called
  once per phase by the runner. This is correct by construction, but there is no telemetry field that lets
  an agent *verify* 1,460 applications; `get_grid_status` reports per-tick stats only (`lastStats`), not a
  cumulative tick counter. A season that skips phases via a custom driver would silently apply fewer grid
  slices with no observable count.
- **Prior finding F4 persists:** no test asserts the full-season grid-tick cadence. Static search of
  `tests/**/*.ts` finds no reference to `GRID_TICKS_PER_YEAR` and no test counting 1,460
  `applyGridTickToState` calls; `tests/unit/engine/grid-tick-wiring.test.ts` checks wiring and small loops
  (`tickIndex < 4`, etc.), not the year total. Existing 1,460 assertions are clock/day-log counts, not grid
  applications.
- **Performance caveat (committed-artifact):** `lat.md/validity.md:41` records the live 1 m-grid Night tick
  at ~2 s versus the 50 ms nominal budget in `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS`.
  A 365-day season therefore pays ~12+ minutes of Night closes alone (and every phase runs a kernel slice),
  so "1460 ticks" is correct but expensive; the doc labels 50 ms provisional.

## How to fix

- Add a monotonic `gridTickCount` to `GridFieldEntry`/`lastStats` and surface it in `get_grid_status.lod`
  so an agent can verify 1,460 applications through state.
- Add a test that drives a 365-day season and asserts the grid tick ran 1,460 times (one per phase), plus
  that Night closed 365 times.
- Treat the ~2 s Night-close measurement as a known performance debt; do not claim the 50 ms budget as met
  for 1 m runs.

## Evidence chain

`calendar.ts:6/10/14` → `grid-tick.ts#GRID_TICKS_PER_YEAR:115` → `tick.ts#runTick:102` →
`agronomy.ts:2261` → `grid-tick.ts#applyGridTickToState:1581/1692/1789`. **source-verified**; performance
caveat **committed-artifact**.
