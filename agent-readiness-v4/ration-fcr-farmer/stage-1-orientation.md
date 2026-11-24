# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/49` §3.1 requires herd status, ration scores, reserve cover days and quality — needs versus supply — before a shortage lands.

## Current state

**Works.** `manage_livestock action=reserves|growth_curve`, `get_herd_status` and `snapshot` expose reserves, quality, growth curve and mineral status (`src/farmbench/tools/livestock/registry-livestock-depth.ts:130-172`); `get_observation` publishes herd id/species/head/health/weight fields and forage alerts.

**Broken/missing.** RF-5 still-open: no `rationComplete`, `feedDaysRemaining`, `waterDaysRemaining`, `conditionScore`, `frozenWaterFraction` or hazard/bunk codes in `HerdObservation` (`src/farmbench/engine/observe.ts`/`observe-views.ts`). RF-6 still-open: opening herd reserves are zero (probe `H-001 0 0`), so an agent buying stock starts exposed before any feed call.

## Fix

Add nutrition fields to `HerdObservation` and a short-cover opportunity; seed a one-day reserve on purchase.

## Verdict

On-demand reads exist, but the daily brief hides the very numbers this strategy runs on.
