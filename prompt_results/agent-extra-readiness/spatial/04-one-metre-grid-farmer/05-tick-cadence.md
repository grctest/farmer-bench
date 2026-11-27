# Stage 5 — Tick cadence

Question: does a 365-day, four-phase season advance the grid the full 1460 ticks?

## Source-verified cadence

`src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR:112 = TICKS_PER_CROP_YEAR` (`core/calendar.ts`: 365 × 4 = 1460); it also sets the per-tick nutrient demand slice (`grid-tick.ts:604-606`). `gridTickEnabled:287-292` returns false for `standard`, otherwise requires `gridRef && zones`; `applyGridTickToState:815` returns the input state by reference when disabled.

Wiring: `applyGridTickToState ← src/farmbench/engine/agronomy.ts` tail slot ← `runTick` (`tick.ts#CANONICAL_SYSTEM_ORDER:26-43`) on every phase. `updateDirtyChunks` advances dirty chunks on M/A/E ticks (`:920-943`), Night closes them (`:859-909`) and writes `state.gridQuality`.

## Runtime probe [runtime-probed]

`pure.ts`: `TICKS_PER_CROP_YEAR = 1460`, `PHASES_PER_DAY = 4`. `bun run farmbench run --seed 1` completed **1460 steps**. `state2.ts`: one 1 m cropped Night tick closed 52 chunks and wrote `gridQuality`. A 1 m realism full-year CLI run was attempted but terminated after 300 s, so the *observed* tick loop is 1460 for the standard driver; the grid-tick constant is the same authority for realism.

## Verdict

**Works by construction [source-verified]**, with a performance caveat: the constant and wiring guarantee 1460 grid phases in a realism run, but the 1 m probe did not complete a season within the audit budget (F1).

## Fix

Publish `GRID_TICKS_PER_YEAR` in `get_grid_status` and add a benchmark assertion for per-tick cost at 1 m; use `--cellM 5` for full-season integration probes.
