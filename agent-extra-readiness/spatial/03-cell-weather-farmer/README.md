# Cell-weather farmer — readiness audit index

Scope: one narrow systems lens — **does the live per-cell weather path (`cellDelta` → grid tick) drive grid-tick water, thermal and hail state in a realism run, and are those effects real, observable and correct?** The audit adopts an agent playing a `--seed 1` season through the public tool surface, runs small `bun` probes that import the named symbols, and traces every action to a live caller and an observable effect. It does not audit broad profitability, climate-regime catalogs, work-window flags, marketing, home life or succession, and it does not treat the grid as available under `standard`.

## Probe setup

Environment: `export PATH="/workspace/.tools:$PATH"` (default `bun` is broken), `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-03`, fixed seed `1`, no live model provider invoked. `bun --version` → `1.4.4`. Source was read in place; no probe hit a transient parse error, so no mirror was needed (a stray `src/farmbench/engine/agronomy.ts.new` from another process was observed but never imported or edited). Probe scripts live in [`probes/`](probes/) and are small symbol/dispatcher probes only. No `src/`, `tests/`, `lat.md/` or code file was modified.

Probes actually executed (all output below was observed, not fabricated):

| Probe | Command | Observed result |
|---|---|---|
| Environment check | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `stateHash e4f7b0d0…` (node_modules repaired) |
| Cell symbols + determinism | `bun .../probes/s03-cell-symbols.ts` | two `cellDelta('1', day 100, cell 23, morning)` calls identical; phase changes temp delta (`-0.0694` → `-0.4417`); `cellWeatherInputs` hot/cold `tMinC 10.5 / 9.5`, `precipMm 22 / 18`; hail band cols `35..46` contiguous, peak `hailSwath01 0.839`; drift mask `40/1000` cells nonzero; `qDay` with hot-vs-cold temp delta `1` vs `1` |
| Dispatcher season (realism) | `bun .../probes/s03-season.ts` | opening `F-001` has `gridRef` + 1 zone; `get_grid_status` at opening `liveGrid: null`, after ticks `moistureMm 153.95`, `zoneMoistureMm {Z-01: 153.95}`, checksum `32496af0`; `get_grid_status`/`get_field_status`/observation contain no `qDay`, `nutrientQ`, `drift` or `lod`; `lastGridTickStats()` night `qDayByZone {}`, `fieldQDay 1` |
| Zone-crop close | `bun .../probes/s03-crop-close.ts` | after `plant_field` (with and without `zoneId`), `field.cropStand === false`, `zones[0].cropStand.cropId === 'corn'`; night stats `qDayByZone {}`, `fieldQDay 1` |
| Season determinism | `bun .../probes/s03-determinism.ts` | two independent `--seed 1` sessions to day 21: identical `checksum 9af15619` and `moistureMm 116.52830538808564` |
| LOD + hail live tick | `bun .../probes/s03-lod-hail.ts` | default 256 MB cap at 1 m → `estMB 16.7`, `degraded false`; tight cap emits `GRID_LOD_DOWNGRADE` notice and `lodDegraded true`; live M tick physical accumulator `161800` (no hail) vs `160312.753` (active hail event) |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent sees under `realism_v1` before it acts, and what the grid/LOD read exposes.
2. [Seeded cell delta](02-seeded-cell-delta.md) — seed/day/phase addressing, determinism, and the `cellWeatherInputs` conversion.
3. [Live tick wiring](03-live-tick-wiring.md) — `runTick` → agronomy tail → `updateDirtyChunks` → moisture and running-day channels.
4. [Thermal and hail](04-thermal-and-hail.md) — GDD/thermal quality and the hail debit to physical quality.
5. [Hail swath](05-hail-swath.md) — seeded band geometry and whether it reaches physical quality.
6. [Unwired helper](06-unwired-helper.md) — live caller of `cellWeatherInputs` (premise correction) and other named helpers with no caller.
7. [Crop and spray outcome](07-crop-and-spray-outcome.md) — zone-crop/yield path, spray drift, and `driftExposure01` consumers.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the probes prove vs what the agent can observe and what settles.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Severity summary: **1 Critical, 4 High, 2 Medium, 1 Low**. Top three:

1. **Critical** — Night close never runs for realism-zone crops: `isCroppedField` checks only `field.cropStand`, but `plant_field` writes the stand to `field.zones[].cropStand`, so `qDayByZone` stays `{}` all season.
2. **High** — the temp delta is cancelled in the thermal channel: `thermalQuality` is hard-coded to `1` and the same GDD value scales both the accumulator and its weight.
3. **High** — `driftExposure01` is computed per cell but has zero consumers; spray outcomes use field-level wind instead.

## Documentation grounding

Design intent read in section 1: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-internals.md#Level of detail`, `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/simulation.md#Phase clock` and `#Tick ordering`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/crops.md#Crop development`, `lat.md/crop-operations.md#Interventions`, `lat.md/spatial-realism.md#Field zones`.
