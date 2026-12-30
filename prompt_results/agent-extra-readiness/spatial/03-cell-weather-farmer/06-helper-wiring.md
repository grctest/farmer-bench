# 06 — Helper wiring

Find live callers of every exported weather helper named by the docs, including `cellWeatherInputs`, and record any that exist only in docs/tests.

## Live-caller map (source-verified via `rg` over `src/` and `scripts/`)

| Helper | Definition | Live caller(s) | Status |
|---|---|---|---|
| `cellDelta` | `weather-field.ts:200` | `grid-tick.ts:1009` (`updateDirtyChunks`) | live, single caller |
| `cellWeatherInputs` | `weather-field.ts:321` | `grid-tick.ts:1024` (`updateDirtyChunks`) | live, single caller |
| `hailSwathForDay` | `weather-field.ts:147` | `grid-tick.ts:947` (`updateDirtyChunks`), plus `standardCellWeatherFor` (`weather-field.ts:443`) | live |
| `cellGeometryFor` | `weather-field.ts:90` | `cellDelta`, `standardCellWeatherFor` | live via `cellDelta` |
| `standardCellWeatherFor` | `weather-field.ts:372` | tests + `validity/authority-map.ts:112` only | **advisory, zero production caller** (docs say so) |
| `DRIFT_EXPOSURE_FACTOR` | `weather-field.ts:37` | `cellDelta:310` | live constant |
| `driftExposure01` (field on `CellWeatherDelta`) | `weather-field.ts:66`, produced `:309` | `grid-tick.ts:1156` and `:1194` (`driftRetention: 1 - delta.driftExposure01`) | live consumer |
| `sprayDepositCell` | `kernels.ts:206` | `grid-tick.ts:1153` (default tick path) | **live — docs call it advisory-only** |
| `updateDirtyChunks` | `grid-tick.ts` (module-private) | `runCellKernels` inside `applyGridTickToState` (`:1719`, `:1843`) | live |

## Findings from helper wiring

1. **`cellWeatherInputs` is genuinely live.** It has exactly one caller, `grid-tick.ts:1024`, and that path feeds `waterCellTick`, thermal quality and GDD. There is no dead duplicate path: `standardCellWeatherFor` is not called anywhere in `src/` or `scripts/` and is labelled advisory in `lat.md/weather.md#Field weather` and `validity/authority-map.ts:112`.
2. **`sprayDepositCell` documentation is stale.** `lat.md/spatial-internals.md#Cell kernels` states: "`sprayDepositCell` … is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick." In the current tree it is called by the default grid tick at `grid-tick.ts:1153` with `rateVsLabel: sprayBefore` and `driftRetention: 1 - delta.driftExposure01`, and its deposit is written back to `layers.sprayDeposit` at `:1158` and its damage to `layers.damage01` at `:1161`. Either the docs or the tick is wrong.
3. **`spatial-realism.md#Grid truth` also drifts from source.** It says the live tick "reads or writes only the N/P/K, moisture and compaction layers". The default tick also writes `gddAccum` (`:1138`), `sprayDeposit` (`:1158`) and `damage01` (`:1161`).
4. **`driftExposure01` has one consumer and it is gated.** It is not read by any crop/agronomy system; it only enters `sprayDepositCell` as `driftRetention`. See `07-crop-and-spray-outcome.md`.
5. **`standardCellWeatherFor` is a published helper with no production caller.** It is explicitly documented as advisory, so this is accepted-but-dead surface rather than an undocumented orphan. Keep it test-only or delete it.

## Verdict

`cellDelta`, `cellWeatherInputs` and `hailSwathForDay` are correctly wired to the live tick. The two documentation contradictions around `sprayDepositCell` and the default-tick layer writes should be fixed; `standardCellWeatherFor` should be formally marked test-only.

## Fixes

1. Update `lat.md/spatial-internals.md#Cell kernels` to describe `sprayDepositCell` as a live default-tick kernel (gated on `rateVsLabel > 1.5` for damage), and update `lat.md/spatial-realism.md#Grid truth` to list `gddAccum`, `sprayDeposit` and `damage01` as default-tick writes.
2. Either delete `standardCellWeatherFor` or guard it behind a test-only export so `knip`/caller audits do not flag it as a production helper.

