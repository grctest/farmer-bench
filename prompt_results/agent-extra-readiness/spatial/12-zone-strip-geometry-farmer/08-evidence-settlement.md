# 08 — Evidence and settlement: what a seeded year can actually prove

## Intent

The brief asks whether a fixed-seed 365-day year produces observable evidence
that strip geometry is correct, or whether correctness is only asserted in
tests. It also asks that zone geometry reach settlement, not just an advisory
reader.

## What exists in the tree

- `realism/bench/bench.json` is a committed **seed-1, 1,460-tick full-year**
  tick bench with `gridEnabled: true`, `zonesEnabled: true`, `cellM: 1`,
  `cells: 161,800` and a `finalStateHash`
  (`a8713b8e…c1e54c8`). It records timing (p50/p95) and total wall time, but
  **no `qDayByZone`, no `strip` rows and no per-zone geometry**.
- `docs/reference/scripted-year-baseline.json` is a committed 365-day,
  seeds 1/2/3 reference year, but its `ruleset` is `standard` and it records
  only NAV/profit/finalHash — again no `qDayByZone` and no strip geometry.
- The `reference:check` tooling (`scripts/check-reference-year.ts`) runs a
  365-day scripted year; a live run is too slow for this audit environment
  (~10 s+ per simulated day, as noted in `verification.md`).
- Unit tests (`tests/unit/engine/p1-spatial-realism.test.ts`,
  `tests/unit/engine/enh-slice-02.test.ts`, the strip test in
  `tests/unit/engine/grid-tick-wiring.test.ts`) cover boundary cases
  (over-acres rejection, equal split, tail headland, zero rows).

## Settlement path verified

- `src/farmbench/engine/crop-completion-harvest.ts:735` and
  `src/farmbench/engine/crop-completion.ts:1434` apply
  `gridQualityFactorFor(state, field.id, order.zoneId)` to the zoned harvest
  settlement. `gridQualityFactorFor` reads
  `state.gridQuality.fields[field.id].qDayByZone[zoneId]` (grid-tick.ts:280),
  which is written by `closeNightChunks` using the strip geometry.
- `src/farmbench/engine/scoring.ts` → `zoneCropValues`
  (via `cropAssetValues`) consumes `qDayByZone` for growing-crop NAV.
- `probes/probe-04-live-caller-and-evidence.seed1.ts` (2 days, seed 1,
  28/12 ac winter wheat) shows the quality factor moving the scored total:
  `growingCrops` 86 → 89 and net NAV 22,052,728 → 22,052,731 cents when zone
  quality is flattened to 1.

## Observable geometry in a live run

`probes/probe-03-live-dispatcher.seed1.ts` and `probe-05-public-zone-config.seed1.ts`
record what an agent can actually see after a day:

- `get_grid_status` → `liveGrid.strips.zones[*].{startRow, rows, cols, coveredCells}`
  and `strips.headlandRows`.
- `state.gridQuality.fields[*].qDayByZone` and `fieldQDay`.
- `get_grid_status` → `liveGrid.lod.qDayByZone` (from the last tick stats) and
  `liveGrid.checksum` / `liveGrid.liveChecksum`.

The seed-1 opening field is 20/20 acres (405/404 rows), so the default seeded
run does not demonstrate uneven weighting unless the agent calls
`define_management_zones` or a probe rewrites zones (we did both).

## What works

- Geometry reaches settlement and scoring through a single canonical state
  field; it is not advisory-only.
- A day-scale fixed-seed probe produces observable evidence: strip rows,
  covered cells, headland rows, `qDayByZone`, `fieldQDay` and NAV movement.
- The engine's geometry tests cover proportional splits, over-acres rejection,
  tail headland and empty zones.

## What is broken or missing

- **F-06 (Low) — no committed year-scale geometry evidence.** Neither the
  committed seed-1 tick bench nor the reference year records `qDayByZone` or
  strip geometry; there is no committed full-year zoned attempt with uneven
  acreage. An auditor cannot prove year-long strip correctness from the
  committed artifacts alone.
- **F-07 (Low) — `smoke` does not exercise the farm.** `bun run farmbench
  smoke --seed 1` prints `m0_noop_clock_smoke`, advances 4 phases, and says
  "does not run farm mechanics and is not a scored benchmark run". It cannot
  configure fields with uneven zones as the prompt suggests.
- **Test boundary gap:** the 1-zone uniform and planted-zone GDD tests in
  `grid-tick-wiring.test.ts` currently fail because day-1 planted stands are
  killed before the rollup (see `07-live-caller.md`), so those acceptance
  probes do not exercise the intended geometry path as written.

## Fix

- Commit a seed-1, 365-day zoned reference artifact that records, per field,
  the strip rows/covered cells/headland rows and the final `qDayByZone`, so
  geometry correctness is observable from a merged artifact rather than only
  from unit tests.
- Add a `--zones <json>` option to the smoke CLI (or a dedicated
  `farmbench probe zones --seed 1` command) that runs a short dispatcher day
  with deliberate uneven zones, or update the prompt to use
  `define_management_zones` via a dispatcher probe.
- Fix the two stale day-1 crop fixtures in `grid-tick-wiring.test.ts` so the
  §B acceptance probes test strip rollups as intended.
