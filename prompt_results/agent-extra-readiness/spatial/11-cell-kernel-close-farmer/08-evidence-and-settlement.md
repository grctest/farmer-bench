# Stage 8 — Evidence and settlement

## Question

Does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the whole close cosmetic?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` (line 11) makes NAV the single source of truth; `lat.md/state-model.md#NAV views` (lines 37–40) wraps the scoring fold for reports. `lat.md/spatial-realism.md#Grid truth` (lines 15–17) says rasters are run-scoped truth advanced on the grid cadence, and `#Parallel determinism and caching` says zone means are memoized for readers. `lat.md/persistence-formats.md#Grid snapshots` (lines 31–35) says grid rasters persist beside state snapshots so replay restores exact truth. Together these imply a closed quality raster that is durable and decision-relevant.

## What works

- A full seed-1 season is driveable through the public phase machinery: 1460 `end_phase` advances reached `yearIndex 1, day 1, ticks 1460`; 365 Night stats were recorded with checksums (probe F).
- NAV does move over the year: 21,134,000 → 10,707,059 (probe F), so settlement and finance are live — just not driven by `q_day`.
- Checksums are produced and refreshed at each close (`31b0c2c2` at the first close, `db0ba06c` at the last), so the raster state changes are observable at the module level.

## What is broken or missing for an AI agent

- **Only 16 of 365 nights actually closed a cell**, all with `fieldQDay 0`; the other 349 nights report the alloc default `1` because the field was fallow (stand failed, `cumulativeQuality 0.02`) (probe F).
- **The closed raster has no observable downstream effect.** Distinct `fieldQDay` values over the whole year were `{0, 1}`; zeroing the raster in probe E left `computeNav` at 21,059,643 and stand quality at 0.74551. `obsQDayMentions 0/4` and `gridToolQDayMentions 0` confirm the agent never sees it.
- **Final `lastNightClosed` is null** in the live session after the season (probe F), so even the audit's own close record is absent at the end.
- **The raster is not integrity-bound.** `snapshotGrid` stores `qDay` but checksums only `LAYER_NAMES`; probe G tampered `qDay 1 → 1.5`, the checksum stayed `9279cd5e`, and restore accepted it. A replay can therefore silently change closed quality.
- **A crop stand can fail while the grid keeps a stale `qDay`** (alloc default 1), so any future consumer would read a misleading "perfect quality" value for a failed stand.

## Fix

1. First fix F1/F2 so every cropped night closes with real samples; then add a seed-1 regression that asserts `nightsWithNonzeroClose` tracks days with a live stand and that `fieldQDay` takes more than two distinct values across the year.
2. Wire `qDayByZone`/`fieldQDay` into one settled quantity (stand `cumulativeQuality`, growing-crop NAV or harvest grade) and assert in a probe that perturbing the raster changes that quantity by the expected direction/magnitude.
3. Include `qDay` (and accumulators) in `snapshotGrid`/`restoreGrid` checksums and surface `lastNightClosed`, `qDayByZone` and `qDayChecksum` in `get_grid_status` so the close is visible and tamper-evident to the agent.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:725-769`, `#refreshChecksum:360-368`; `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76`, `#restoreGrid:79-130`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/observability.ts#getGridStatus:450-538`; `--seed 1` probe F (`nightCount: 365`, `nightsWithNonzeroClose: 16`, `distinctFieldQDay: [0,1]`, NAV `21134000 → 10707059`, `entryLastNightClosed: null`); probe E `navUnchanged: true`; probe G `restoreThrew: null`.
