# The cell-weather farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/03-cell-weather-farmer.md` against the current tree (`realism_v1`, seed 1).
Lens: is the live per-cell weather path (`cellDelta` → `cellWeatherInputs` → grid-tick water / thermal / hail state) real, observable and correct end to end through the public tool surface and the 365-day season?

## Verdict

**Ready (post-implementation, 2026-12-31) — the per-cell weather path is live, observable and reaches settlement; every finding in this audit was implemented and verified by `tests/unit/engine/cell-weather-settlement.test.ts`.**

The original audit's double-check (kept for provenance): the per-cell weather
path was live and deterministic, but settlement collapsed it to a zone/field
mean and the agent could not observe per-cell weather. After the fixes:

- **Per-cell weather reaches settlement.** `closeNightChunks` publishes
  `qDayMinByZone`/`qDayMaxByZone` and a bounded per-zone `weatherByZone`
  summary; `gridQualityFactorFor`/`gridHarvestQualityFactorFor` fold the
  within-zone spatial severity in, so a hail band crossing every full-width
  zone no longer averages to factor 1 (and the wet-excess debit makes a wet day
  settle distinct cell `qDay` values).
- **Observability gap closed.** `get_grid_status` now prefers the settled
  `state.gridQuality` seam over morning tick placeholders and returns
  `nutrientQByZone`, per-zone weather summary and quality distribution;
  `get_observation` carries a compact `grid` block (`qDay`, `qDayByZone`,
  `qDayMin/MaxByZone`, `nutrientQByZone`, `weatherByZone`, `cellM`,
  `lodDegraded`, `lastNightClosed`).
- **Thermal and hail.** The cell temperature delta now feeds the frost side of
  thermal quality; the grid physical debit and the field/zone kill gate share
  one hail swath authority (`hailSwathIntensityForField` over
  `hailSwathForDay`).
- **Drift priced at label rate.** `driftExposure01` scales with wind speed
  (calm air drifts nothing) and debits management quality through
  `DRIFT_QUALITY_DEBIT`, not only through over-label tissue damage.
- **Docs match the tick.** `lat.md/spatial-realism.md`, `lat.md/weather.md`
  and `lat.md/spatial-internals.md` describe the actual default-tick layer
  writes, the drift pricing seam and the single swath authority.
- **Works.** `updateDirtyChunks` calls `cellDelta` inline on every dirty cell
  and feeds `cellWeatherInputs` into `waterCellTick` (moisture), per-cell GDD
  and thermal quality, and the physical-quality hail debit; `qDay` closes at
  Night and reaches harvest yield through `gridQualityFactorFor`;
  `hailSwathForDay` is a deterministic contiguous band; the
  `GRID_LOD_DOWNGRADE` notice is visible to the agent in the observation feed.

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` probes in `probes/` (short dispatcher runs and pure-function probes; not a full 365-day dispatcher year — see `verification.md`).
- `source-verified` — file/symbol reads and `rg` live-caller chains.
- `doc-verified` — the required `lat.md` docs and root `README.md`.

## Report contents

- [verification.md](verification.md) — method, probes, anchors, year-scale evidence, limitations
- [01-orientation.md](01-orientation.md) — what the agent sees before acting (grid weather state, LOD notice)
- [02-seeded-cell-delta.md](02-seeded-cell-delta.md) — `cellDelta` determinism and spatial structure
- [03-live-tick-wiring.md](03-live-tick-wiring.md) — `updateDirtyChunks` inline wiring into moisture and running-day channels
- [04-thermal-and-hail.md](04-thermal-and-hail.md) — temperature delta into thermal quality/GDD and hail into physical quality
- [05-hail-swath.md](05-hail-swath.md) — `hailSwathForDay` band contiguity and whether it reaches quality
- [06-helper-wiring.md](06-helper-wiring.md) — live callers of every named weather helper
- [07-crop-and-spray-outcome.md](07-crop-and-spray-outcome.md) — crop development/yield and spray/drift outcomes
- [08-evidence-settlement.md](08-evidence-settlement.md) — does per-cell weather settle, or is it advisory-only
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | Tool/observation surface: no grid weather or per-cell state; `GRID_LOD_DOWNGRADE` notice is visible |
| `probes/probe-02-seeded-cell-delta.seed1.ts` | `cellDelta`/`hailSwathForDay` are deterministic at seed 1; swath is a contiguous 65-column band |
| `probes/probe-03-live-tick-wiring.seed1.ts` | Dispatcher run: wet day 178 changes per-cell `moistureMm` (178.6–181.6), closes 161,800 cells, `qDay` identical everywhere on that day |
| `probes/probe-04-hail-thermal-drift-outcomes.seed1.ts` | Pinned hail event debits swath cells (`qDay` 0.947→0.916); zone mean dilutes to 0.942; thermal delta moves heat stress; drift bites only above 1.5× label |

Run any probe with `bun <path>`; each `.out` file is the captured stdout of the run.

