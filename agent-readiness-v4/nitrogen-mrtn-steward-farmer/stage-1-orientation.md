# Stage 1 — Orientation

The agent needs soil pools, pH and credit-relevant rotation history before spending on nitrogen.

## Intended behavior

`lat.md/crops#Soil` and `lat.md/precision-agronomy#Soil testing` describe one soil model (water, temperature, N/P/K, pH, compaction) and a priced soil-test path to real nitrate credits. `lat.md/tools#Observations` promises compact truthful views.

## What works now (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-192`) returns acres, trafficability, `soilWaterMm`, `soilTempC`, GDD, crop stage, field history, zones, prescriptions and `stoneLoad: field.stoneLoad ?? 0` (`:192`).
- `get_soil_report` / `get_soil_status` (`src/farmbench/tools/registry/observe.ts#getSoilReport`, `observability.ts#getSoilStatus`) expose class/lime status and a low-confidence texture prior with pH/P/K/OM; completed tests carry nitrate credit and turnaround (`src/farmbench/engine/soil-test.ts`).
- Application ledgers remain readable through `get_fertilizer_applications` / `get_manure_applications` (`src/farmbench/tools/registry/observe.ts`).

## What is broken or missing now

- **NM-6 residual:** `buildObservation` (`src/farmbench/engine/observe.ts`) still has no `nutrient` view or fertility opportunity. NM-4 is now FIXED: `get_field_status` exposes a `soil` block with N/P/K/pH/OM (`src/farmbench/tools/registry/observability.ts:178-186`) and `get_nutrient_status`/`get_nitrogen_balance` (`:1071,1103`) are registered.

## Exact fixes

1. Add an observability-gated `soilNutrients` block to `src/farmbench/tools/registry/observability.ts:158-192`.
2. Add a `nutrient` observation view + `visibleProfitOpportunities` entry naming `get_corn_mrtn_n_rate_band`/`fertilise_field`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
