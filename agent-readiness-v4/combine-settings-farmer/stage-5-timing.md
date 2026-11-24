# Stage 5 — Timing

Harvest-day suitability, moisture-coupled loss and shatter must constrain the cut.

## Intended behavior

`lat.md/weather#Work windows` and `lat.md/crop-operations#Harvest losses` describe work-window suitability, moisture-coupled loss and crop-specific shatter.

## What works now (source-verified)

- Moisture-coupled loss and humidity-aware field drydown remain wired into yield (`src/farmbench/engine/crop-completion.ts`, `harvest-moisture.ts`).
- **N-05 partial fix:** `soybeanShatterBushelsPerAcre` now has a live caller at `src/farmbench/engine/crop-completion.ts:865`, so the published shatter rule reaches yield.

## What is broken or missing now

- **N-04:** `assessWorkWindow` still has no harvest-completion gate (grep-verified); `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts`) remains opt-in and advisory.
- **N-05 residual:** `shatterLossFactor` (`timing-curves.ts`) still has no production caller.

## Exact fixes

1. Gate `harvest_field` on `assessWorkWindow(...).harvest.status` or document advisory-only semantics.
2. Wire or delete the remaining dead shatter helper.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
