# Stage 1 — Orientation

## Intended behavior

A crops agent must first see its fields and their trafficability/growth stage, the weather, its capacity, and the status of paid-but-undelivered input orders before acting. `lat.md/tools#Observations` says `buildObservation` publishes field truth plus `pendingInputs` so the agent does not plant before seed arrives; `lat.md/crops#Crops and soil#Soil` says `isTrafficable`/`soilTrafficabilityReason` gate fieldwork. `lat.md/tool-catalog#Observation and memory` lists the observation/status tools, and `lat.md/scheduler#Crew capacity caveat` says `get_action_capacity` reports the same state-derived slots the scheduler uses.

## What works now

Seed-1 probe confirmed all primary orientation reads are exposed and functional:

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:94`) returns `F-001` with 40 acres, `trafficable:true`, soil water/temp, `gddAccrued:0`, `crop:null`, zone/prescription data. `get_soil_status` (`:1204`) and `get_zone_detail` (`:211`) cover soil and zones.
- `get_crop_guide` (`:1005`) returns GDD target 1425, stage ladder, and published thresholds (safe storage ≤ 15.5%, moisture dock bands).
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:149`) reports `windowHours:6`, `crew:1`, `machines:10`, `trucks:1`, `availableCrewHours:5.66`, overhead reserve — the state-derived capacity the scheduler actually uses (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`).
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation:643`) publishes `opportunities`, dates, cash, and `pendingInputs` (`:740`, `:1162`). After ordering inputs, `pendingInputs` listed both the seed and fertilizer orders with quantities and due days (probe-confirmed).
- Weather/trafficability reads are wired via `lat.md/weather` (`get_forecast`, `get_climate`) and the observation builder's work-window alerts.

## What is broken or missing now

- **F-11 (Medium-High, still-open): `get_input_market` is a calculator, not a view.** The handler at `src/farmbench/tools/registry/markets.ts:1620-1642` computes `inputAvailability(numberArg('stock',0), numberArg('requested',0), numberArg('reputation',1))` and `bulkDiscountCents(...)` from defaulted numeric arguments. Seed-1 probe: `get_input_market({})` → `{available:0, discountCents:0}`. An agent cannot see the catalog's per-product price, supplier, unit, stock, or ETA from the advertised "input market" tool.
- **F-17 (Low, still-open): generated crop schemas remain broad.** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:148-152` merges `COMMON_TOOL_ARG_KEYS` (`:24`) into every generated schema, so crop tools advertise ~100–130 keys including irrelevant herd/colony keys. Cosmetic; dispatch validation tolerates aliases (`src/farmbench/runner/tool-validation.ts#validateToolArgs`).
- **F-10 residual (Low): no per-field harvest-moisture forecast in guidance.** `get_crop_guide` publishes only generic thresholds; it does not surface predicted field harvest moisture early enough for the agent to plan drying capacity before harvest. (The sale-time rejection hint is now fixed — see stage 5/6.)

## Exact fixes

1. **F-11:** rewrite `get_input_market` in `src/farmbench/tools/registry/markets.ts:1620-1642` to backfill from `context.catalog.products.products` and live `state.scheduled`/`state.inventory`, returning per-product `{productId, unit, unitPriceCents, supplierId, onHand, etaDay}`. Keep the existing pure calculator under a separate `quote_bulk_discount` tool. Cite `lat.md/machinery-labor#Inputs and upkeep`.
2. **F-17:** generate per-tool key sets from handler signatures instead of the broad `COMMON_TOOL_ARG_KEYS` merge, and add a schema-vs-handler parity test over `exportToolSchemas()`.
3. **F-10 residual:** add a bounded `predictedHarvestMoisturePct` line to `get_crop_guide`/`get_field_status` derived from `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` and the seeded weather forecast, so the agent can pre-book dryer capacity.
