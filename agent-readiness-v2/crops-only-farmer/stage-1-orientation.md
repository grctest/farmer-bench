# Stage 1 — Orientation

The agent must see field trafficability, growth stage, input deliveries, weather windows, and its own capacity before acting. This stage is largely healthy: every documented read tool works and exposes the intended facts. The one significant exception is the input-price/availability view, which is still a no-argument calculator that reports zero availability.

## Intended behaviour (design)

- Observation should expose field trafficability and sensing fidelity (`lat.md/crops#Soil`, `lat.md/crops#Crop development`), growth stage and crop guidance (`lat.md/crops#Crop development`), input deliveries via `pendingInputs` (`lat.md/tools#Observations`, `lat.md/agent-readiness#Strictly crops-only farmer`), and up to four actionable opportunities with `id`/`tool`/`label`/`requires` (`lat.md/tools#Observations`).
- Capacity must be state-derived so the slots `get_action_capacity` reports are the slots the scheduler can actually bind (`lat.md/scheduler#Crew capacity caveat`, `lat.md/machinery-labor#Machinery wear`).
- Input price/availability should be a catalog-and-inventory-backed view (`lat.md/machinery-labor#Inputs and upkeep`).

## What works now (verified, seed 1)

- `get_field_status` returns per-field `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, `crop`, `zoneCount`, `headlandAcres`, `zones`, `prescriptions`, and a sensor-fidelity note (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`). Probe: `F-001`, 40 ac, trafficable, 140 mm water, 10 °C soil, 0 GDD.
- `get_crop_guide` returns `gddTarget: 1250` for `corn_early` and a bulletin with stages, moisture thresholds, and zone/lot guidance (`src/farmbench/tools/registry/observability.ts`).
- `get_observation` returns the full `Observation`. Probe keys include `pendingInputs`, `opportunities`, `workOrders`, `alerts`, `deadlines`, `cashFlow`, `fields`, `readiness`, `notices`. `pendingInputs` correctly tracks paid-but-undelivered orders (`src/farmbench/engine/observe.ts#buildObservation`), so the agent can avoid planting before seed arrives.
- `opportunities` now publishes four objects with `id`/`tool`/`label`/`requires` (`crop` → `plant_field`, `value_added_line`, `direct_sale`, `perennial`), confirming the Wave-A observability fix (`lat.md/tools#Observations`).
- `get_action_capacity` now reports state-derived slots: probe returned `crew:2`, `machines:10`, `schedulableMachines:10`, `schedulableCrew:1`, `availableCrewHours:11.66`, and order counts (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `lat.md/scheduler#Capacity`). This is the FIXED capacity-honesty work from Wave B.
- Weather/work-window views exist (`get_climate`, `manage_work_windows`) per `lat.md/weather#Work windows` and `lat.md/weather#Daily weather`; field trafficability is already in `get_field_status` (`src/farmbench/engine/soil.ts#isTrafficable`).

## What is broken or missing now

- **F-11 (Medium-High, still-open): `get_input_market` is not a market view.** `src/farmbench/tools/registry/markets.ts:1476-1500` calls `inputAvailability(numberArg(input,'stock',0), numberArg(input,'requested',0), numberArg(input,'reputation',1))` and `bulkDiscountCents(...)` from defaulted numeric args. Probe call with `{}` returns exactly `{available: 0, discountCents: 0}`. An agent following the docs to "check `get_input_market`" is told there are no inputs, while `order_input` with a real catalog id succeeds. It cannot enumerate products, prices, suppliers, units, or shock state.
- **F-17 (Low, still-open): broad generated schemas.** Crop read tools expose ~100-130 generic keys from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:145-152`). This is harmless for reads but bloats the provider schema; validation now tolerates known aliases (`src/farmbench/runner/tool-validation.ts#validateToolArgs`).
- Starting observation includes `herds` and a `crewHint` pointing at `hire_worker`. A strict crops-only agent can ignore these; the owner `W-owner` is always eligible, so they do not block crop work (`src/farmbench/engine/scheduler/index.ts#availableOperatorIds`).

## Exact fixes

1. **F-11** — In `src/farmbench/tools/registry/markets.ts#get_input_market` (`:1476`), backfill from `context.catalog.products.products` and live `state.inventory`/`state.finance.cashCents`: return a per-product list of `{productId, unit, unitPriceCents, supplierId, stockUnits, etaDay}` with macro/supplier-shock price multipliers applied. Keep the existing zero-arg calculator behind a separate `quote_bulk_discount` tool. Cite `lat.md/machinery-labor#Inputs and upkeep`.
2. **F-17** — Generate per-tool key sets from handler signatures in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and set `additionalProperties:false` consistently; add a schema-vs-handler parity test over `exportToolSchemas()`.

## Evidence

Dispatcher probes `/tmp/opencode/probe-crops-discover.ts` and `/tmp/opencode/probe-crops-marketing.ts` (seed 1): `get_field_status`, `get_crop_guide`, `get_input_market`, `get_action_capacity`, `get_observation` outputs quoted above.
