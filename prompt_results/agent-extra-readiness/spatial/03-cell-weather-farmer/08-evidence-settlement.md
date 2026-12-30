# 08 — Evidence and settlement

Does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## What settles (runtime-probed, seed 1)

| Link | Probe evidence | Verdict |
|---|---|---|
| `cellDelta` → `cellWeatherInputs` → `waterCellTick` → `layers.moistureMm` | probe 3: wet day 178, per-cell `moistureMm` 178.56–181.59 across columns | **real state mutation** |
| → `runningDayQ` → `closeDayCell` → `layers.qDay` | probe 3: 161,800 cells closed at Night 178; `qDay` 0.9465485 | **real state mutation** |
| hail `hailSwath01` → `physicalQuality` → `qDay` | probe 4: swath centre cell 0.947 → 0.916 | **real, measurable** |
| `qDay` → `gridQualityFactorFor` → harvest yield/quality | probe 4: zone factor 0.942; source: `crop-completion-harvest.ts:735-760` | **reaches settlement** |
| temperature delta → `thermalQuality` | probe 4: heat stress 0.98/0.88/0.78 at ±1 °C; live day 178 thermal = 1 | **wired, latent in sample window** |
| `driftExposure01` → `sprayDepositCell` → damage | probe 4: 0 at 1× label; 0.136 vs 0.20 at 2× label | **priced only over label** |
| per-cell weather → crop development / stand kill | `advanceAllZones` uses field weather; kill uses field scalar swarm | **does not reach** |

## Settlement collapse (the core caveat)

Every per-cell value that reaches harvest does so through `gridQualityFactorFor`, which returns a **zone or field mean** of per-cell `qDay`:

- `closeNightChunks` rolls up per-zone `qDay` with `qDayRollup({cellsByZone, zoneAcres})` (`grid-tick.ts:1479-1489`).
- `zoneStripsForField` maps zones to **full-width horizontal row strips** (`grid-tick.ts:638-685`).
- Per-cell weather varies primarily by **column** (hail band, drift direction, precip residual), and every full-width strip samples every column, so each zone's mean is nearly the same. Probe 3: Z-01 = Z-02 = 0.946549. Probe 4: the 0.916 swath-centre cell becomes a 0.942 zone multiplier.

The effect is therefore per-cell in the raster but averaged away at the only settlement seams (harvest factor, observation tool). The per-cell path is real, not advisory-only, but it is **not** per-cell in any outcome an agent or the scorer sees.

## Year-scale evidence and limitation

A full 365-day live dispatcher year is impractical in this environment (~10–30 s per simulated day). Year-scale evidence is therefore:

- `realism/bench/bench.json`: committed seed-1 full-year run — `ticks: 1460`, `cells: 161800` at 1 m, `gridNightClose.n: 365`, `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. This confirms the per-cell grid runs all 1,460 slices and 365 Night closes at seed 1.
- Short fixed-seed probes in `probes/` establish the live wiring, determinism and outcome links above.

This limitation is recorded in `verification.md`.

## Verdict

The live per-cell weather path is **real** — it mutates grid state (moisture, GDD, thermal, physical) and reaches yield through `gridQualityFactorFor`. It is **not advisory-only**. However it is **not observable per cell** by the agent, it **never reaches crop development or stand kill**, and its per-cell detail is **collapsed to zone/field means** at settlement. Agentic readiness for this lens is therefore partial.

## Fixes

1. `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` — support column strips or a per-zone quality distribution (e.g. worst-zone or weighted mean over `qDay`) so a hail band across a zone is not diluted into a uniform zone mean.
2. `src/farmbench/tools/registry/grid.ts#liveGridSummary` — expose settled `qDay`/`qDayByZone` (from `state.gridQuality`) and a bounded per-zone channel mean (`thermal`, `physical`, `water`, `nutrient`) plus `nutrientQByZone`, so the agent can see that per-cell weather changed state.
3. `src/farmbench/engine/agronomy.ts#createAgronomySystem` — thread the cell temperature and per-cell hail swath into `advanceAllZones`/`evaluateCropKillGates` (or document that the spatial weather grid is quality-only and does not drive phenology or kill).

