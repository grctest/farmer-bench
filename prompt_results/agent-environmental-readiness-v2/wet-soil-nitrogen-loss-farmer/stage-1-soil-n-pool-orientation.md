# Stage 1 — Soil N pool orientation

The agent sees mineral N and saturation state before timing applications.

## What works
`createSoil` seeds nitrate, ammonium and active-organic pools from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:189-215,101`). Observation publishes mineralization/denitrification flux (`observe-views.ts:1638-1661`) and, since the previous run, `soilAmmoniumKgHa` and `activeOrganicNKgHa`. `get_nitrogen_balance` and `get_nutrient_status` are registered tools; a runtime probe of `get_nitrogen_balance` returned `soilNitrateKgHa`, `waterFilledPoreSpace`, `denitrificationKgHaToday`, `anaerobicGateOpen` and `seasonPrecipMm`.

## What is broken or missing for an agent
The N balance tool does not show leaching or a season-to-date process ledger, and `wetSpringRetention` is not echoable from a work order.

## Fix
Add leaching and ledger fields to the read tool (`findings-and-fixes.md#F2,F3`).

## Evidence
[S] source-verified, [R] runtime-probed. Design basis: `lat.md/crops.md#Soil`, `lat.md/nutrient-herd-detail#Timing and retention`.
