# The cell-weather farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/03-cell-weather-farmer.md` against the current tree (`realism_v1`, seed 1).
Lens: is the live per-cell weather path (`cellDelta` → `cellWeatherInputs` → grid-tick water / thermal / hail state) real, observable and correct end to end through the public tool surface and the 365-day season?

## Verdict

**Partially ready — the per-cell weather path is live and deterministic, but settlement collapses it to a zone/field mean and the agent cannot observe per-cell weather.**

- **Works.** `updateDirtyChunks` calls `cellDelta` inline on every dirty cell and feeds `cellWeatherInputs` into `waterCellTick` (moisture), per-cell GDD and thermal quality, and the physical-quality hail debit; `qDay` closes at Night and reaches harvest yield through `gridQualityFactorFor`; `hailSwathForDay` is a deterministic contiguous band; the `GRID_LOD_DOWNGRADE` notice is visible to the agent in the observation feed.
- **Broken / missing for an agent.** The per-cell temperature delta never feeds frost stress or zoned crop development; the per-cell GDD accumulator has no reader; the per-cell hail swath is a different geometry from the field swath that actually kills a stand; and the grid/zone rollup averages column-varying weather across full-width zone strips so every zone settles to the same `qDay` (probe 3: Z-01 == Z-02 == 0.946549; probe 4: swath-centre cell 0.916 → zone factor 0.942).
- **Observability gap.** `get_grid_status` exposes only `qDayByZone` from the *last tick* stats (which are reset to `{}`/`fieldQDay: 1` on every M/A/E tick), never `nutrientQByZone`, never per-cell weather; `get_observation` has no grid block at all. Only the LOD notice is surfaced.
- **Drift is consumer-only above 1.5× label.** `driftExposure01` is consumed via `driftRetention` in `sprayDepositCell` (`grid-tick.ts:1153`), but at label rate the damage is 0 with or without drift (probe 4); wind speed itself never affects `driftExposure01`.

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

