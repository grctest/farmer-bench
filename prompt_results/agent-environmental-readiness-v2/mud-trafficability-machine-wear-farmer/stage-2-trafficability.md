# Stage 2 — Trafficability

Question: is fieldwork genuinely blocked when soil is saturated or frozen, with a reason-specific code?

## Design intent

`lat.md/weather.md#Work windows` says `isTrafficable` has two gates (frozen <2 °C and a wet field-capacity threshold); `lat.md/crops.md#Soil` names `soilTrafficabilityReason`.

## What works (source-verified)

- `src/farmbench/engine/soil.ts#soilTrafficabilityReason(soil)` (`:462-472`) returns `'frozen'` when `soil.temperatureC < 2`, `'saturated'` when available-water fraction ≥ 0.85 (`TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `:400`) or WFPS ≥ 0.75 (`TRAFFICABILITY_MAX_WFPS`, `:408`), else `'trafficable'`. `#isTrafficable` (`:630-632`) is the boolean wrapper.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` uses `isTrafficable(cropNutrients.soil)` OR `tileReopensField(...)` (`tile-drainage.ts:373`) at `:955-965`, then ANDs `!floodActive` and an optional `trafficOverride` at `:966-970`. So flooding and tile drainage both change the verdict, not just soil texture.
- `src/farmbench/engine/coop-system.ts:1019-1021` and `:789` use the same helpers to refuse contractor operation on untrafficable ground, so the gate is shared with hired work.
- `src/farmbench/engine/machinery-system.ts:239-265` pauses active orders whose field reason is `'frozen'` unless `trafficOverride`, so a late freeze does not silently add wear.

## What is broken / missing for an AI agent

- The wet thresholds are constants (0.85 / 0.75) documented in `lat.md/weather.md#Work windows` as "~95% field-capacity wet threshold"; a user of the docs would predict a different boundary than source. Record the source constants as authoritative.
- `trafficOverride` is a hidden field flag (`agronomy.ts:969-970` casts `field` to access it) rather than a tool argument on normal field work; an agent cannot deliberately force work except through the work-order seam described in `scheduler/work-orders.ts:422`.

## How to fix

- Align `lat.md/weather.md` wording with the 0.85/0.75 constants, and expose `trafficOverride` as an explicit, priced argument on the relevant work-order tools.
