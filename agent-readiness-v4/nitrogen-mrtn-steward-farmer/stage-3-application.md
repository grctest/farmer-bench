# Stage 3 — Application

Product-to-nutrient conversion, fertilizer/lime work orders and pH sufficiency must reach real state.

## Intended behavior

`lat.md/crops#Nutrients and fertilizer` and `lat.md/tool-domains` describe catalog products converted to N/P/K, applied through capacity-bound work orders, with lime shifting pH and sufficiency.

## What works now (source-verified)

- `fertilizerNutrientApplication` / `isFertilizerProductId` (`src/farmbench/engine/fertilizer.ts`) convert products to nutrients; `fertilise_field` settles a `fertilize_soil` work order and records an application (`src/farmbench/tools/registry-work-orders.ts`).
- `applyNutrients`, `applyLime`, `phQualityFactor`, `nutrientSufficiency`, mineralization/denitrification and mass balance (`src/farmbench/engine/soil.ts`) remain live in the tick path.
- Lime/nitrate guidance and fertilizer history reads are registered.

## What is broken or missing now

- **NM-8:** validation still accepts `rateLbPerAc` (`src/farmbench/tools/registry.ts:272,325`) but the handler reads only `rateLbPerAcre ?? rate_lb_ac` (`src/farmbench/tools/registry-work-orders.ts:424`), so that alias fails at runtime.
- No N-sufficiency read-out reaches the agent (NM-4/NM-6), so pH-driven sufficiency cannot be verified before application.

## Exact fixes

1. Add `rateLbPerAc` to the handler reads at `registry-work-orders.ts:424` or remove it from `registry.ts:272,325`.
2. Surface `nutrientSufficiency`/pH in the field-status soil block (stage 1 fix).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
