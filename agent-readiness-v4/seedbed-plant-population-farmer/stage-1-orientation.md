# Stage 1 — Orientation

Can the agent see the ground it is trying to establish a stand on?

## Intended behavior

`lat.md/crop-operations.md#Interventions`, `lat.md/crops.md#Crops and soil#Soil`, `lat.md/weather.md` describe texture/trafficability and stand history feeding the establishment decision.

## What works now (source-verified)

- New read-only `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:1158-1219`) returns emerged/target plants, `crustLossPct`, `replantRecommended`, `replantFeasible` and `enablingTool:'plant'` (`:1204-1218`).
- Field observation projects soil class, water-filled pore space and compaction (`src/farmbench/engine/observe-views.ts:1158-1176`).

## What is broken or missing now

- **SB-04:** `get_field_status` still lacks `populationFactor`, `seedQuality` and `yieldPotentialPerAcre`; no establishment block.
- No optimum population/depth/downforce guidance in `get_crop_guide`.

## Exact fixes

1. Add an `establishment` projection shared by field status and the plant result; add `get_seed_population_guide`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
