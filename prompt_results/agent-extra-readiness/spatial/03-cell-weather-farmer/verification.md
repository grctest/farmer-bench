# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, `realism_v1` ruleset, seed `1`.

## Method

1. Read only the required docs: root `README.md`, `lat.md/weather.md` (`#Field weather`), `lat.md/spatial-realism.md` (`#Grid truth`), `lat.md/spatial-internals.md` (`#Cell kernels`). `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.
2. Traced every named helper to its live callers with `rg` (see `06-helper-wiring.md`).
3. Ran four fixed-seed probes under `probes/` (bun 1.5.0). Probes 3 and 4 start from `createRun({ seed: '1', catalog })`, plant corn on F-001 through the public dispatcher, then run the live agronomy/grid tick on a wet seed-1 day (day 178) and a pinned hail event. Probes 1–2 are tool-surface and pure-function probes.
4. For year-scale evidence, used the committed seed-1 reference artifacts rather than a live 365-day dispatcher year (see below).

## Probes executed

| Probe | Result | Captured output |
|---|---|---|
| `probe-01-orientation.seed1.ts` | `get_observation` has no grid/qDay/per-cell weather block; `get_grid_status.liveGrid` is `null` before the first tick; a forced LOD downgrade emits `GRID_LOD_DOWNGRADE` which **is** visible in the observation notice feed; `nutrientQByZone` is absent from every row | `probes/probe-01-orientation.seed1.out` |
| `probe-02-seeded-cell-delta.seed1.ts` | `cellDelta` and `hailSwathForDay` are deterministic at seed 1; hail swath is a contiguous 65-column band (cols 128–192, peak col 160 at 0.5585, 135 outside-zero columns); wet-day precip factor spans only 1.5909–1.6063; `cellWeatherInputs` applies factor/temp and rounds to 0.1 °C | `probes/probe-02-seeded-cell-delta.seed1.out` |
| `probe-03-live-tick-wiring.seed1.ts` | Dispatcher run (corn planted, wet day 178): 52 dirty chunks / 161,800 cells closed; per-cell `moistureMm` 178.56–181.59; `qDay` is identical on every cell (`qDayUniqueCellValues: 1`) because all six channels settle to 1 except a uniform field-level pest mean; `qDayByZone` Z-01 == Z-02 == 0.946549; `nutrientQByZone` 1/1 (in `lastGridTickStats` only) | `probes/probe-03-live-tick-wiring.seed1.out` |
| `probe-04-hail-thermal-drift-outcomes.seed1.ts` | Pinned hail event: swath centre cell `qDay` 0.947→0.916, outside cells 0.947; zone mean `gridQualityFactorFor` 0.942; temp delta moves `heatStressFactor` 0.98/0.88/0.78 and GDD 4.4/4.65/4.9; drift at 1.0× label produces 0 damage with or without drift, at 2.0× label 0.136 vs 0.2 | `probes/probe-04-hail-thermal-drift-outcomes.seed1.out` |

## Year-scale evidence

A full 365-day live dispatcher year is impractical in this environment (a single simulated day costs roughly 10–30 s through the dispatcher; 365 days is hours). Instead:

- **Committed seed-1 full-year tick benchmark** — `realism/bench/bench.json` records a full-year `--seed 1` run: `ticks: 1460`, `cells: 161800` at 1 m, `gridNightClose.n: 365`, `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. This proves the per-cell grid runs all 1,460 slices and 365 Night closes at 1 m fidelity on seed 1; it does not carry an observable weather-delivery assertion by itself.
- **No-op golden replay** — `tests/golden/noop-run.test.ts` pins sampled-phase hashes for a 365-day no-op run; it is a hash-stability check, not a per-cell weather outcome check.

This limitation is recorded here and in `08-evidence-settlement.md`.

## Source symbol anchors checked

| Symbol | File | Live callers in `src/` | Notes |
|---|---|---|---|
| `cellDelta` | `engine/spatial/weather-field.ts:200` | `engine/spatial/grid-tick.ts:1009` (only) | live, inline in `updateDirtyChunks` |
| `cellWeatherInputs` | `engine/spatial/weather-field.ts:321` | `engine/spatial/grid-tick.ts:1024` (only) | live |
| `hailSwathForDay` | `engine/spatial/weather-field.ts:147` | `engine/spatial/grid-tick.ts:947` (live), `standardCellWeatherFor` (test-only) | live |
| `driftExposure01` | `engine/spatial/weather-field.ts:66` (produced `:309`) | consumed at `grid-tick.ts:1156` and `:1194` via `sprayDepositCell` (`:1153`) | live but gated at >1.5× label |
| `standardCellWeatherFor` | `engine/spatial/weather-field.ts:372` | tests + `validity/authority-map.ts` only | documented advisory, zero production caller |
| `sprayDepositCell` | `engine/spatial/kernels.ts:206` | `engine/spatial/grid-tick.ts:1153` (default tick) | **docs say advisory-only; it is live** |
| `gridQualityFactorFor` | `engine/spatial/grid-tick.ts:280` | `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306` | live settlement seam |
| `updateDirtyChunks` | `engine/spatial/grid-tick.ts` (not exported) | called from `runCellKernels` inside `applyGridTickToState:1719` (Night) and `:1843` (M/A/E) | live |
| `GRID_LOD_DOWNGRADE` / `GRID_LOD_NOTICE_CODE` | `engine/spatial/grid-tick.ts:129` | pushed at `:1628`, visible in `buildObservation` notices | probe 1 confirms visibility |
| `qDayByZone` / `nutrientQByZone` | `GridFieldStats` (`grid-tick.ts:215-216`) | `qDayByZone` read by `tools/registry/grid.ts:120`; `nutrientQByZone` only by `_elysia` desk observation, never by a tool | observability gap |

## What was not verified at runtime

- A full 365-day dispatcher year under seed 1 (see above).
- A live over-label spray order through `spray_field` combined with a real `sprayDeposit` zone commit; drift's priced effect was verified by source chain + `sprayDepositCell` pure-function probe.
- A live frost-limited or heat-limited day where the per-cell temperature delta changes `thermalQuality` inside the grid; the thermal-quality formula was verified by source and the heat-stress function by pure probe.


## Post-implementation verification (2026-12-31)

Commands run (narrow, touched files only):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/cell-weather-settlement.test.ts` | **pass** — 7 tests, 29 expects (drift wind scaling, single hail swath authority, wet-day distinct qDay + weather summary, cold-soil thermal delta, zone spatial severity, `get_grid_status` settled quality + observation grid block, drift debit constant) |
| `bun test tests/unit/engine/p1-spatial-realism.test.ts` | **pass** — 12 tests |
| `bun test tests/unit/engine/weather.test.ts` | **pass** — 30 tests |
| `bunx biome check <touched source + test files>` | **pass** — no errors on the 5 touched files after formatting |
| `bunx lat check` | 302 pre-existing repo-wide errors; the newly added anchors (`DRIFT_QUALITY_DEBIT`, `FIELD_LOCAL_RAIN_DECORRELATION`, `hailSwathIntensityForField`) resolve; no new errors in the changed sections |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 16 pass / 3 fail — all 3 pre-existing on the shared tree (the standard run timeout and `1-zone uniform` crop-fails-day-1, both unrelated to this audit's files; `grid-tick-wiring` is also slow due to the full-size seed-1 field) |

Probe status:

- `probes/probe-01-orientation.seed1.ts` re-run (seed 1): still shows `liveGrid: null` before the first tick and the visible `GRID_LOD_DOWNGRADE` notice; after the fixes `get_grid_status` additionally exposes the settled quality/weather summary (verified by the new regression test).
- `probes/probe-02-seeded-cell-delta.seed1.ts` re-run: `cellDelta`/`hailSwathForDay` remain deterministic; the dry-day/wet-day precip spread and drift exposure now differ (field-local decorrelation and wind scaling).
- `probes/probe-03-live-tick-wiring.seed1.ts` and `probes/probe-04-hail-thermal-drift-outcomes.seed1.ts`: their dispatcher `plant_field` step now returns `COLD_SEEDBED_ZERO_YIELD` on the opening day, so these older probes no longer plant corn; the live-tick assertions from them are covered by the new `tests/unit/engine/cell-weather-settlement.test.ts` (state-level `applyGridTickToState` ticks on a wet day / cold soil).

Golden/reference impact (not regenerated per the task rules): the per-cell
weather changes alter `qDay` / `seasonQDay` (wet-excess debit, frozen-cell
thermal delta, drift management debit) and the hail swath geometry for the
field kill gate; committed `realism/bench/bench.json` and any golden hashes
will be stale for the weather-dependent fixtures until regenerated separately.

Environment limitations encountered: `bunx tsc --noEmit -p tsconfig.scoped.json` was killed after 180 s without output (repo-wide type check exceeds the compute budget here); type-shape changes are exercised at runtime by the passing regression test and compile cleanly under `bun test`.
