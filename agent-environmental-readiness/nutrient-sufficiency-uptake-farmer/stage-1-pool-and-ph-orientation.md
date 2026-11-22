# Stage 1 — Pool and pH orientation

Before applying anything, the agent needs to see soil N/P/K pools and pH. The read surface for **pools** is healthy: `get_field_status` publishes exact, free, immediate values. What is missing is the **state that matters for physiology** — there is no sufficiency, uptake, or demand-curve view, and the compact observation shown every round carries only nitrate-N. The agent can see the starting conditions but cannot see how close the crop is to being capped.

## What works

- `get_field_status` is registered once (`src/farmbench/tools/registry/observability.ts#getFieldStatus:91-100`, `name` at `:94`) with `phase: '*'`, so it is callable in any phase including Night. Its handler returns an exact soil block: `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, and `ph` (all rounded to 0.1), plus texture, organic matter, water and temperature (`observability.ts:164-171`). This is the pool+N/P/K+pH orientation the persona needs, and it is real state, not a notice. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/crops#Soil]]
- The compact `FieldObservation` in `buildObservation` does expose `soilNitrateKgHa` from `field.soil.nitrateNitrogenKgHa` (`src/farmbench/engine/observe.ts:186`, populated at `:696`), plus field `trafficable`, water, temperature, GDD and crop stage (`:173-190`). These values are live and phase-safe.
- `soil_test` is a real read path: it is registered with `phase: '*'` (`src/farmbench/tools/registry/field-work.ts:676-681`), costs $15 per composite, and returns seeded pH/P/K/nitrate/ammonium results after 1–3 business days (`field-work.ts:681`, result conversion at `:1325-1335`). `get_fertilizer_applications` publishes prior applications (`src/farmbench/tools/registry/observe.ts:525-527`). [[lat.md/precision-agronomy#Soil testing]]
- The fallback schema for `get_field_status` accepts `fieldId`/`field_id`, `fieldIds`/`field_ids`, `cursor`, `limit` and `include_zones` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_field_status`), so a generated tool caller can scope the read precisely. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No sufficiency or uptake readout anywhere.** A caller trace of `sufficiency`, `uptakeShapes`, `betaUptake` and `nutrientUptake` across `src/farmbench/tools/**` returns zero files. `buildObservation` (`observe.ts:667`) has no nutrient-quality or sufficiency alert source. The agent sees pool magnitudes but cannot tell whether the crop is currently at 100% sufficiency or 40%, nor which nutrient is Liebig-limiting.
- **The compact observation omits P, K and pH.** `FieldObservation` (`observe.ts:173-190`) carries only `soilNitrateKgHa`. An agent relying on the standard per-round observation (rather than explicitly calling `get_field_status`) will plan N applications blind to P, K, and pH.
- **The paid soil test is undercut by free exact truth.** `get_field_status` publishes the same pH/P/K values instantly and at no cost, while `soil_test` charges $15 and 1–3 days of latency (`field-work.ts:681`). For this persona there is no information edge to buying a test; the "soil-test status" step is effectively a no-op decision.
- **No enabling tool for a low-sufficiency state.** There is no `get_sufficiency`, no demand-curve return, and no `nutrientAlerts()` feeding `buildObservation`; the only guidance tools are MRTN-oriented (`observe.ts:570`, `get_mrtn_band`), which the persona is explicitly out of scope for and which ignore P/K/manure credits per their own warning (`observe.ts:734`).
- `soilTrafficabilityReason` (`soil.ts:322-326`, alias `:342`) still has no production caller, so even the boolean `trafficable` cannot be explained — a minor carry-over from the rain audit that also blocks "why can I not spread today?" orientation.

## How to fix

1. Add `phosphorusKgHa`, `potassiumKgHa`, `soilPh`, `nutrientSufficiency` and `limitingNutrient` to `FieldObservation` (`observe.ts:173-190`) and populate them in the builder at `:670-700` from `field.soil` and a new lightweight sufficiency computation, so every round shows the same truth as `get_field_status`.
2. Add a `get_nutrient_status` read tool that returns per-nutrient sufficiency, `nutrientQuality`, the active `cropUptakeShapes` and `betaUptakePeak` for the planted crop, and a plain-language `enablingTool: 'fertilise_field'` hint with the candidate product and rate — this is the enabling surface the persona's timing decision needs.
3. Add a `nutrientAlerts()` source to `buildObservation` (`observe.ts:667`, alert assembly near `:930-960`) so a sufficiency drop below a published threshold surfaces before yield is capped, rather than only after harvest.
4. Return `soilTrafficabilityReason(field.soil)` from the blocked-work response so a spreading delay is actionable.

## Evidence

Source-verified: `observability.ts:91-100,164-171`; `observe.ts:173-190,525-527,667,696,734`; `field-work.ts:676-681,1325-1335`; `soil.ts:163-173,322-326,342`; `tools/input-schema-fallbacks.json` (`get_field_status`). Caller traces for sufficiency/uptake terms across `src/farmbench/tools/**` returned no files. Runtime dispatcher probe unavailable (environment EIO), see folder README.
