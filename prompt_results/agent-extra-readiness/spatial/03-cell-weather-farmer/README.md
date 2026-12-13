# Cell-weather farmer audit

Lens: the live per-cell weather path (`cellDelta`) drives grid-tick water, thermal and hail state while the exported `cellWeatherInputs` helper is intentionally unwired.

**Verdict: PARTIAL** (0 High, 2 Medium, 3 Low)

Premise correction: in the current source `cellWeatherInputs` **is** wired. `src/farmbench/engine/spatial/grid-tick.ts:138` imports it and `:736` calls it inside `updateDirtyChunks`. The helper the authority map records as unwired is `standardCellWeatherFor` (`src/farmbench/validity/authority-map.ts:113-118`). This audit reports the source, not the prompt's premise.

Evidence policy: source-only audit. No dispatcher/script probe, app run, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: grid weather state and LOD notice |
| [stage-2-seeded-cell-delta.md](stage-2-seeded-cell-delta.md) | Seeded determinism of `cellDelta` |
| [stage-3-live-tick-wiring.md](stage-3-live-tick-wiring.md) | `updateDirtyChunks` wiring |
| [stage-4-thermal-and-hail.md](stage-4-thermal-and-hail.md) | Temperature delta, GDD, thermal quality, hail debit |
| [stage-5-hail-swath.md](stage-5-hail-swath.md) | `hailSwathForDay` geometry to physical quality |
| [stage-6-unwired-helper.md](stage-6-unwired-helper.md) | Live versus unwired weather helpers |
| [stage-7-crop-and-spray-outcome.md](stage-7-crop-and-spray-outcome.md) | Crop development, spray outcome, `driftExposure01` |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/weather.md#Field weather`
- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/spatial-internals.md#Cell kernels`
- `src/farmbench/engine/spatial/weather-field.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/spatial/kernels.ts`

## Headline

Per-cell precipitation, temperature and hail are computed inline in the live grid tick and do reach moisture, GDD/thermal quality and physical quality. Drift exposure is passed to a spray kernel whose deposit input is never written by an application, so it has no observable effect in a fresh run. The weather itself is deterministic by construction; only the per-cell readout is missing from the agent surface.
