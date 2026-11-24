# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/crops.md`, `lat.md/tool-domains.md` and `prompts/03-crops-only-farmer.md` §3.1 require `get_field_status`, `get_crop_guide`, `get_action_capacity`, observation `pendingInputs` and soil/weather views that expose trafficability, growth stage and input deliveries.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/observe.ts#buildObservation:1110` publishes `pendingInputs`, opportunities and field status; `src/farmbench/tools/registry/observability.ts` reads trafficability; `src/farmbench/tools/registry/profit-levers.ts` exposes levers; `get_action_capacity` lives in `src/farmbench/tools/registry/scheduler.ts`. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` so these status tools expose real arguments (F-12 fixed). The clock is 4 phases × 365 days = 1460 ticks.

**Broken/missing.** F-11 (Medium-High, still-open): `get_input_market` (`src/farmbench/tools/registry/markets.ts:1208-1229`) is a no-arg calculator returning `{available, discountCents}` from defaulted numeric args; an agent cannot see per-product price, supplier, unit, stock or ETA. F-10 residual: `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:24` exists but is not surfaced by `get_crop_guide`/`get_field_status`, so drying cannot be planned early. F-17: generated crop schemas remain broad (cosmetic).

## Fix

Backfill `get_input_market` from `catalog.products.products` plus live inventory/scheduled orders; keep the calculator as `quote_bulk_discount`. Surface `predictedHarvestMoisturePct` in `get_crop_guide`/`get_field_status`.

## Verdict

Core orientation works; price discovery and harvest-moisture foresight are missing.
