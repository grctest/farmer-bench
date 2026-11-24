# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.1 asks whether `get_field_status`, `get_climate`, `get_upcoming_obligations` and `get_water_status` reveal rights, well flow, annual cap and last-irrigation state.

## Current state

**Works (source-verified, runtime not re-probed).** `get_water_status` returns live rights, wells, use, recent energy and `recommendedSourceId` advice (`src/farmbench/tools/registry/water.ts:45-90`), plus per-field `windowAdvice` (`:76-86`). `get_field_status` carries `soilWaterMm`, `soilTempC`, drainage/tile state and water-filled pore space (`src/farmbench/tools/registry/observability.ts:176-212`). The winterisation deadline is now published with `enablingTool:'winterise_irrigation'` (`src/farmbench/engine/observe-alerts.ts:653-654`).

**Broken/missing.** IW-06 residual: field status still omits rights/annual cap/well capacity/last-irrigation/window advice, so an agent reading only the primary field tool cannot see its water budget.

## Fix

Add the water-budget keys to the field row or a cross-link to `get_water_status`. Exact fix in `findings-and-fixes.md`.

## Verdict

Water state is observable, but split across two tools with the primary field read incomplete.
