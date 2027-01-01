# Verification

Audit of `prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md` against the
tree as of 2026-12-29. Fixed seed `1`, ruleset `realism_v1`.

## Method

- Read `README.md` and the non-test `lat.md` docs named by the prompt:
  `lat.md/spatial-realism.md#Grid truth`, `lat.md/scheduler.md#Coverage encoding and zone commits`,
  `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md#Grid observability tool`.
  (`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.)
- Traced every helper the docs name to its live callers and its observable
  effect (see table below).
- Ran four fixed-seed `--seed 1` probes through the live dispatcher / engine
  (`probes/`), each captured to a `.out` JSON file.

## Evidence classes

- `runtime-probed` — `probes/*.seed1.out` (dispatcher calls `get_grid_status`,
  `get_field_status`, `start_work_order`, `activate_work_order`,
  `configure_machine`, `end_phase`, `end_day`, `buildObservation`, plus
  `createGridRef` / `cellRngIndex` / `uniform` checks).
- `source-verified` — file/symbol reads and `rg` caller scans in `src/`.
- `doc-verified` — `lat.md` and root `README.md`.
- committed-artifact — `realism/bench/bench.json`,
  `realism/baseline/2026-12-01/baseline.perf.json`,
  `docs/reference/scripted-year-baseline.json`.

## Live-caller chain

| Helper | Live caller(s) (non-test) | Observable effect |
|---|---|---|
| `grid.ts#CHUNK_CELLS` (64) | used inside `grid.ts` geometry / `cellOffsetInChunk` | 64×64 chunk math in `createGridRef`; probe 1: 200×809 field → 52 chunks |
| `grid.ts#createGridRef` | `layers.ts#allocFieldGrid`, `grid-tick.ts` (delta encode), `scheduler/work-orders.ts#coverageGridForOrder` | raster dims; probe 1 geometry matches expected; probe 3 coverage grid |
| `grid.ts#cellRngIndex` | `layers.ts#seedSoils`, `spatial/weather-field.ts:239` | per-cell seed draw; probe 2 stable across layouts, distinct per salt |
| `layers.ts#allocFieldGrid` | `grid-tick.ts#ensureFieldGrid`, `spatial/io.ts#restoreGrid` | 18 layers × 161,800 cells; probe 2 entry created after 1 tick |
| `grid-tick.ts#gridTickEnabled` | `grid-tick.ts#applyGridTickToState`, `validity/performance.ts:436` | gate for the live grid tick; probe 1 `true` |
| `grid-tick.ts#GRID_TICKS_PER_YEAR` | `grid-tick.ts` per-tick nutrient demand (1083/1096/1097) | 1,460; probe 2 matches `TICKS_PER_CROP_YEAR` |
| `grid-tick.ts#applyGridTickToState` | `agronomy.ts:2467` (inside `createAgronomySystem` → `runTick`) | mutates rasters each phase; probe 2 checksum moves per phase |
| `scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` | `work-orders.ts#coverageGridForOrder`, `assertCoverageInvariants`, `workOrderCoverageNote` | cap fallback + notice; probe 3 |
| `scheduler/work-orders.ts#coverageGridForOrder` | `advanceWorkOrder` (line 1280-1283) | returns `null` past cap; probe 3 |
| `scheduler/work-orders.ts#workOrderCoverageNote` | `observe-views.ts:3030` (observation), `tools/registry/scheduler.ts` coverage view | `coverageNote` in observation; probe 3 |
| `observe.ts#buildObservation` | runner / tools (`get_observation`) | carries notices + `coverageNote`; probe 3 |

## Probes

| Probe | Result summary |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | 526 tools; `get_grid_status` exposes grid (cellM 1, 200×809, chunkCells 64); `liveGrid` null pre-tick; `get_field_status` / observation expose no grid; `rulesetId: realism_v1`, `gridTickEnabled: true` |
| `probes/probe-02-allocation-tick.seed1.ts` | entry after 1st tick; 18 layers × 161,800 cells, 52 chunks, 11.6 MB; tick constant 1,460; 4-phase day, checksum `811c9dc5 → c0730ab2`, replay matches; `cellRngIndex` 83712 in both layouts; distinctive salt draws |
| `probes/probe-03-coverage-cap.seed1.ts` | 1 m whole-field: null grid, `cell-cap`, 1 fallback notice, `coverageNote` in observation; 5 m / 10 m / one-zone: `full` |
| `probes/probe-04-grid-observability.seed1.ts` | after a day `liveGrid` populates (cellM 1, moisture, zone strips 405/404 rows, cache, LOD, 161,800 cells); `gridQuality` empty on fallow field; observation has no grid |

## Sources inspected

- `src/farmbench/engine/spatial/grid.ts`
- `src/farmbench/engine/spatial/layers.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/spatial/io.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/capacity.ts` (context)
- `src/farmbench/engine/agronomy.ts` (grid tick insertion)
- `src/farmbench/engine/observe.ts`, `observe-views.ts`
- `src/farmbench/tools/registry/grid.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry-work-orders.ts`,
  `registry-work-order-zones.ts`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/effects.ts`
- `tests/unit/engine/grid-tick-wiring.test.ts` (queue coverage)

## Limitations

- **No full 1,460-tick dispatcher year was executed.** One phase tick costs
  ≈3.4 s here (5 ticks in ≈17 s in probe 2), so a 365-day run is ≈1.4 h. The
  year-scale claim is backed by source verification plus the committed seed-1
  full-year artifacts `realism/bench/bench.json` and
  `realism/baseline/2026-12-01/baseline.perf.json` (1,460 ticks, cellM 1,
  gridEnabled, 161,800 cells, `finalStateHash
  a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`).
- `docs/reference/scripted-year-baseline.json` was read, not regenerated.
- Only the opening farm (F-001, 40 ac, 200×809 m, Z-01/Z-02) was probed; other
  fields were not.
- No live model provider was invoked.

---

## Implementation verification (2026-12-31)

Post-fix re-checks run against the current tree. The audit's original probes and
sources above are unchanged; fresh probe captures were written to
`probes/*.recheck.out`.

| Command | Result |
|---|---|
| `bunx biome check --write <10 touched src/test files>` then `bunx biome check <same files>` | 0 errors, 7 pre-existing unrelated warnings |
| `bunx biome check --write scripts/reference-year-common.ts tests/unit/validity/reference-prose.test.ts` | Fixed formatting; clean |
| `bun test tests/unit/w1-run-config-detail.test.ts` | 9 pass, 0 fail (`createRun threads spatial.cellM into the field gridRef`) |
| `bun test tests/unit/engine/work-orders-zones.test.ts` | 28 pass, 0 fail (`planForZoneRequest defaults coverage…`, cap note now `simplified`) |
| `bun test tests/unit/tools/burn-threshold-surface.test.ts` | 4 pass, 0 fail (`field observation names the 1 m grid geometry`) |
| `bun test tests/unit/engine/partial-coverage-settlement.test.ts` | 11 pass, 0 fail (mask geometry seam) |
| `bun test tests/unit/engine/coverage-mask-note.test.ts tests/unit/engine/coverage-run-cap.test.ts` | 13 pass, 0 fail (`cell-cap → simplified`) |
| `bun test src/_astro/tests/coverage-receipt.test.ts` | 9 pass, 0 fail (cell-cap receipt renders degraded placeholder) |
| `bun test tests/unit/validity/reference-prose.test.ts` | 9 pass, 0 fail (`grid evidence summary compacts the settled 1 m grid seam`) |
| `bun run lat check` | exit 1: 302 pre-existing repo errors; none mention `spatial-realism`, `gridTickEnabled`, or the reworded 1,460-slice text |
| `bun prompt_results/.../probes/probe-01-orientation.seed1.ts` | exit 0; observation `mentionsGrid: true`, `mentionsCellM: true`; `gridMentions` includes `start_work_order` and `get_field_status`; geometry matches |
| `bun prompt_results/.../probes/probe-02-allocation-tick.seed1.ts` | exit 0; 18 layers × 161,800 cells, 52 chunks; `GRID_TICKS_PER_YEAR 1460`; checksum changes and replays; `cellRngIndex` stable |
| `bun prompt_results/.../probes/probe-03-coverage-cap.seed1.ts` | exit 0; 1 m whole field → `cell-cap` + `{mapState:'simplified', capValue:100000}`; default 40-ac order → `orderCellM 5`; 5 m / one-zone stay `full` |
| `bun prompt_results/.../probes/probe-04-grid-observability.seed1.ts` | exit 0; observation `fieldKeys` includes `grid`; fallow `gridQuality` `{fields:{}}` as expected |
| `bun run types` | terminated by 180 s timeout (`exit 0` from timeout wrapper; SIGTERM). Environment-limited; not reported as a pass. |

Fresh output files: `probes/probe-01-orientation.recheck.out`,
`probes/probe-02-allocation-tick.recheck.out`,
`probes/probe-03-coverage-cap.recheck.out`,
`probes/probe-04-grid-observability.recheck.out`.

Blocked: regenerating `docs/reference/scripted-year-baseline.json` (F7) requires
`bun run reference:year` (three 365-day dispatcher years), excluded from this
pass by the task constraints.
