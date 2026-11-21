# Stage 1 — Orientation: does the agent see pH, class and lime history per field?

## Intended behavior

The agent must be able to see, before spending, each field's pH, soil class, and lime history so it can decide where correction pays. Design intent: one soil model carries water, nutrients, pH and compaction per field (`lat.md/crops.md#Crops and soil#Soil`), soil class sets a yield ceiling (`lat.md/enterprise-economics.md#Enterprise economics#Varieties and soil grading`, `src/farmbench/engine/soil-grading.ts:79`), and observation projects field truth without leaking internals (`lat.md/tools.md#Agent tools#Observations`). `buildObservation` is the provider loop's per-round view (`src/farmbench/engine/observe.ts:643`).

## What works now

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:94`) returns field id, acres, trafficability, soil water/temperature, GDD, crop, zone count and prescriptions. Probe (seed 1) returned `F-001`, 40 acres, `zoneCount: 0`, `soilClass` implicitly absent from this view.
- `get_soil_status` — an alias of `get_soil_report` (`src/farmbench/tools/registry/observability.ts:1201-1218`, handler `src/farmbench/tools/registry/observe.ts:758`) — is the working orientation tool. Probe returned, for `F-001`:
  - `soilClass: "B"`, `soilClassYieldMultiplier: 0.85`, with provenance pointing to `catalog/data/realism/grading.json`.
  - `lime: {status:"none", stale:false, ceilingDragRetained:false, seasonsSinceApplication:0, reason:"no_lime_application"}`.
  - `coarseEstimate.analytes.ph: 6.5` from the texture prior, explicitly `confidence: "low"` and not a lab result.
  - After an applied work order, `lime` became `{status:"incorporated", appliedYearIndex:0, appliedDay:4, stale:false, reason:"lime_within_validity_window"}`.
  - After a completed lab test, `status` flipped to `complete`, `coarseEstimate` became `null`, and `tests[].composites[].analytes.ph` carried the measured value.
- The lime object is computed with `limeStaleStatus` (`src/farmbench/tools/registry/observe.ts:946-977`), so staleness warnings are surfaced where this tool is called.
- The opening field is `loam` soil from `createSoil('loam')` (`src/farmbench/engine/scenario.ts:364-374`), whose texture table pins pH 6.5 (`src/farmbench/engine/soil.ts:162-172`, `createSoil` at `:176`). `INITIAL_NUTRIENTS` gives pH 6.4–6.6 across all textures — every opening is neutral, none acidic.

## What is broken / missing now

- **The primary observation loop is blind to pH.** `FieldObservation` (`src/farmbench/engine/observe.ts:169-186`) contains only `soilWaterMm`, `soilTemperatureC`, `soilNitrateKgHa`, compaction, residue, amendments and intercrop — no `ph`, `soilClass`, lime status or staleness. The `fields` projection at `src/farmbench/engine/observe.ts:648-683` confirms the omission. Agent loop (`get_observation`) output in the probe had field keys `["id","acres","trafficable","soilWaterMm","soilTemperatureC","gddAccrued","soilNitrateKgHa"]` only. A pH-focused agent must know to call a separate tool; there is no pH/lime alert in `buildObservation`. This is LIME-6.
- **`get_field_status` also omits pH/class/lime** even though it is the natural field-orientation read (probe output listed no pH field). This is part of LIME-6.
- **There is nothing to correct.** Because the only field starts at pH 6.5 and `phQualityFactor` is exactly 1 for `[6,7]`, orientation reveals a field that needs no lime. This is LIME-1 and is the root cause of the strategy's failure.
- The coarse prior's pH is a texture lookup, not a field measurement (`createSoilClassCoarseEstimate`, `src/farmbench/engine/soil-test.ts:182-212`); treating it as current truth is unsafe until a lab result arrives.

## Exact fixes

- Add `ph`, `soilClass` (and `soilClassYieldMultiplier`), and a compact `lime` summary to `FieldObservation` and the `fields` projection in `src/farmbench/engine/observe.ts:169-186,648-683`, sourced from `field.soil.ph`, `field.soilClass`, `soilClassYieldMultiplier(field.soilClass)` and `limeStaleStatus(...)`. This gives the agent pH and lime dues in its main loop without a separate call (LIME-6).
- Mirror the same fields into `get_field_status` in `src/farmbench/tools/registry/observability.ts:94`.
- To make the persona viable, add a seed-varied acidic opening (e.g. a field with `soil.ph` around 5.2–5.6) via `src/farmbench/engine/state/opening-scenarios.ts` / `src/farmbench/engine/scenario.ts:364-374`, or expose an agent-visible scenario choice. Without an acid field the pH edge cannot exist (LIME-1).
- Surface a stale-lime alert through `buildObservation`'s alert list when `limeStaleStatus(...).stale === true`, naming `apply_lime` / `soil_test` as the enabling tools (LIME-8).
