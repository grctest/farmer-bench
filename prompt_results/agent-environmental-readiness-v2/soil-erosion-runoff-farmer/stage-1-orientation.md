# Stage 1 — Orientation

The agent sees each field's erosion and runoff exposure before choosing tillage and residue.

## What works
`buildObservation` publishes class-derived `slopePct` (C=6%, B=3%, else 1%) and real residue-based cover (`src/farmbench/engine/observe-views.ts:1566-1584`), plus `soilLostKgHa`, `runoffPKgHa`, `runoffKKgHa`, `waterwayConditionPct`, `soilTexture` and `pondDepthMm` (`:1518-1622`). `lat.md/crops.md#Soil` documents the loss helpers and `lat.md/land-water#Drainage` the waterway seam.

## What is broken or missing for an agent
The named `get_erosion_status` tool (`tools/registry/observability.ts:2287-2327`) computes runoff with `slopePct: 0` and a binary 60/0 cover proxy. A runtime probe showed 0 runoff where the observation derives a non-zero value, so the tool an agent would naturally call disagrees with settlement.

## Fix
Route both paths through one shared `runoffForField` helper (`findings-and-fixes.md#F1`).

## Evidence
[S] source-verified, [R] runtime-probed.

## Renewal (current source)

Stage is fully functional: `runoffForField` (`soil.ts`) is the single authority used by `buildObservation`, settlement and `get_erosion_status` (`tools/registry/observability.ts:2372-2388`), fed by `slopePctForField`/`coverFractionForField`. The former tool-vs-settlement runoff mismatch is resolved.
