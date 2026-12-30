# 01 — Orientation

Does the agent see grid weather state and any LOD downgrade notice before it acts, under `realism_v1`?

## What the design intends

- `lat.md/weather.md#Field weather` — fields see local variation via `hailSwathForDay` and `cellWeatherInputs`; live per-cell truth is `cellWeatherInputs` on the settlement path (`standardCellWeatherFor` is advisory).
- `lat.md/spatial-realism.md#Grid truth` — the grid tick advances rasters in dirty chunks; `gridLiveChecksum` and `lastGridTickStats` expose diagnostics.
- `lat.md/spatial-internals.md#Level of detail` — `lodBriefingWarning` surfaces downgrades and `applyGridTickToState` emits a `GRID_LOD_DOWNGRADE` notice into the Morning briefing, "so a fidelity loss can never be silent".

## What the agent can actually read (probe 1)

`probes/probe-01-orientation.seed1.ts` (`.out`):

| Surface | Result |
|---|---|
| `get_observation` | No grid block; `mentionsGrid: false`, `mentionsQDay: false`, `mentionsPerCellWeather: false`. It carries regional `weather` and field weather outlooks only. |
| `get_grid_status` before the first tick | `liveGrid: null` — the grid entry is allocated lazily by `applyGridTickToState`, so the first orientation read has no grid state at all. |
| `get_grid_status` after a tick | `liveGrid` adds `cellM`, `moistureMm`, `zoneMoistureMm`, `lod.{degraded,warning,fieldQDay,qDayByZone,phase}`, strips. It never returns per-cell weather (`tempDeltaC`, `precipFactor`, `hailSwath01`, `driftExposure01`) and never returns `nutrientQByZone`. |
| `get_field_status` | Hail/weather summary fields (`hailDamagePct`, `rainMmLast24h`, `seasonPrecipMm`, `weatherOutlook`) but no `qDay`, no `cellM`, no per-cell weather. |
| Forced LOD downgrade (`maxGridMB: 0.001`) | Notice `NOTICE-GRID-LOD-F-001`, code `GRID_LOD_DOWNGRADE`, message `"estimated 17.9MB exceeds maxGridMB 0.001MB; cellM 1m → 10m … Fidelity reduced"` is present in the observation notice feed (`visibleInObservation: true`). |

## Verdict

- **LOD downgrade notice — works.** `GRID_LOD_DOWNGRADE` is emitted by `applyGridTickToState` (`grid-tick.ts:1628`) and reaches the agent through the observation notice feed (probe 1). `get_grid_status` also reports `lod.degraded` / `lod.warning` once the entry exists.
- **Grid weather state — not observable before acting.** The agent never sees temperature delta, precipitation factor, hail swath or drift exposure per cell; `qDayByZone` is only visible from the last tick's stats and is reset to `{}` on every Morning/Afternoon/Evening tick (`probe-03` phases: Morning `fieldQDay: 1, qDayByZone: {}`), so a morning read after a Night close shows stale defaults while the settled `gridQuality` in state is invisible to `get_grid_status`.
- **`nutrientQByZone` — not observable.** It exists in `GridFieldStats` (`grid-tick.ts:216`) and `closeNightChunks` (`:1490-1493`) but no tool returns it; only the web-desk read model `_elysia/app/src/sessions/observation.ts:8010` reads it.

## Fixes

1. `src/farmbench/tools/registry/grid.ts#liveGridSummary` — read settled quality from `state.gridQuality.fields[fieldId]` (passed into the row) in preference to `lastGridTickStats()` so `fieldQDay`/`qDayByZone` never regress to `1`/`{}` on a Morning tick; include `nutrientQByZone` from the settled close or from `GridDayCloseReceipt`.
2. Add a bounded per-cell weather summary (min/mean/max `tempDeltaC`, `precipFactor`, `hailSwath01`, `driftExposure01` per zone, counts not rasters) to `GridFieldStats` and expose it via `get_grid_status`.
3. In `src/farmbench/engine/observe.ts#buildObservation`, add a compact `grid` block (per field: `cellM`, `lodDegraded`, `qDay`, `qDayByZone`, `lastNightClosed`) so the single `get_observation` read is not blind to the grid.

