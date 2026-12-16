# Stage 1 — Orientation

Question: under realism, does the agent see grid weather state and any LOD downgrade notice before it acts?

## What works

- **source-verified** the LOD guard emits a `GRID_LOD_DOWNGRADE` notice into the Morning briefing when the grid is coarsened (`spatial/parallel/lod.ts#enforceLOD`, `lodBriefingWarning`; `spatial-realism.md#Grid truth` documents it), so a fidelity loss is agent-visible.
- **source-verified** the capacity tool publishes daylight hours, owner hours and the phase window, and the observation publishes deadlines, so weather-driven work limits are partly visible.
- **source-verified** the field view publishes the grid geometry (`cellM`, width/height cells) through `get_zone_detail`.

## Gaps

- Per-cell weather state (`tempDeltaC`, `precipFactor`, `hailSwath01`, `driftExposure01`) and the resulting `qDayByZone`/`nutrientQByZone` are not exposed by any agent tool; they exist only in the grid-tick receipt/telemetry.

## Fix

- Publish a bounded `gridWeather: { hailSwathActive, driftExposureMax, qDayByZone, nutrientQByZone }` in `get_zone_detail`, sourced from the same Night-close receipt.
