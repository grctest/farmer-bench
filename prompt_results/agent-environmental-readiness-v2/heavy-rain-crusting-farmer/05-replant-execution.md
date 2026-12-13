# Stage 5 - Replant execution

Replant work orders, second seed and labor cost, and a fresh stand with new
window effects.

## What works

- The planting handler recognises a failed or crust-thinned stand as
  replantable (`src/farmbench/tools/registry-work-order-planting.ts:787-800`)
  and returns `REPLANT_REQUIRED` with a `replantEconomics` quote (remaining
  season GDD, crop GDD target, expected yield, surviving stand fraction,
  replant yield fraction, price, replant cost) when `replant` is not passed
  (`registry-work-order-planting.ts:801-831`;
  `src/farmbench/engine/timing-curves.ts:873-960`). `source-verified`.
- Completion replaces the old stand: `applyPlantCompletion` accepts a replant
  when the old stand is failed or `replantRecommended`, and creates a new stand
  with a fresh planting day, GDD, quality history and
  `populationFactor = planterPopulationFactor`
  (`src/farmbench/engine/crop-completion.ts:768-778`, `1100-1135`).
  `source-verified`.
- The incident playbook has a `replant_squeeze` path with `order_seed` and
  `replant_field` actions, `REPLANT_SEED_UNITS` (100) and
  `REPLANT_YIELD_FACTOR` (0.85)
  (`src/farmbench/engine/emergency-response.ts:137-170`, `194-253`).
  `source-verified`.

## Gaps

- **The `replant` flag is not in the provider schema.** `plant_field`'s
  provider-facing schema is `schemaWithExtraArgs('plant_field', ...)` over
  `fallbackArgKeysFor('plant_field')`
  (`src/farmbench/tools/registry/field-work.ts:297-301`;
  `src/farmbench/tools/registry/schema-extras.ts:20-45`), which contains only
  `COMMON_TOOL_ARG_KEYS`, the contractor-booking keys and the zone-scope
  extras. `replant` appears nowhere in
  `src/farmbench/tools/input-schema-fallbacks.ts` (the only `replant` text is a
  `get_planting_thermal_advice` alias at line 18). The schema is
  `additionalProperties: false`, so a strict native tool caller cannot send
  the flag that the handler requires. Dispatch validation for mutation tools is
  intentionally open (`src/farmbench/tools/registry.ts:242-261`), so a model
  that guesses the key may still get through, but the path is not exposed.
  `source-verified`.
- The `REPLANT_REQUIRED` payload names `plant_field` as enabling tool but does
  not state the required flag or its spelling; an agent has no documented way
  to proceed (`registry-work-order-planting.ts:814-830`). `source-verified`.
- The incident `replant_field` action bypasses the normal seed-rate and cost
  settlement: it consumes a fixed 100 kg seed lot and multiplies the existing
  `populationFactor` by 0.85 instead of recomputing from booked seed
  (`emergency-response.ts:216-251`). Two replant authorities with different
  population and cost semantics. `source-verified`.

## Agent consequence

The replant is blocked for an agent that respects the advertised schema. If it
forces the argument, the fresh stand is real, but the two replant paths price
and populate it differently.
