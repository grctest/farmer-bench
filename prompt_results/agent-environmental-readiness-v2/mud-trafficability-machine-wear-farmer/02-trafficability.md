# Stage 2 - Trafficability

Question: is fieldwork genuinely blocked when soil is saturated or frozen, and is the reason specific?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **One live-soil predicate with named reasons.** `soilTrafficabilityReason(soil)` (`src/farmbench/engine/soil.ts:464-474`) returns `frozen` when `temperatureC < 2`, `saturated` when the plant-available water fraction is at least `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85) or water-filled pore space is at least `TRAFFICABILITY_MAX_WFPS` (0.75), else `trafficable`. `isTrafficable` is the boolean form (`:677-679`).
- **The thresholds are published.** Constants at `src/farmbench/engine/soil.ts:402-410`, with WFPS derived by `fieldWaterFilledPoreSpace` (`:413-415`).
- **Agronomy settles the verdict per field each tick** from live soil, tile-reopened drainage and flood state, and writes `field.trafficable` (`src/farmbench/engine/agronomy.ts:1425-1445,1534`).
- **Order creation reads live soil** for the shared window gate (`src/farmbench/tools/registry-work-orders.ts:653-657`, `isTrafficable(field.soil) || trafficOverride`).
- **A forced path exists:** `trafficOverride` lets an order work untrafficable ground and pays forced-work multipliers (`src/farmbench/engine/work-windows.ts`; `src/farmbench/engine/machinery.ts:190-201`).

## What is broken or missing

1. **The wear pass blocks only `frozen`, never `saturated`.** `frozenPaused` is populated when `soilTrafficabilityReason(field.soil) === 'frozen'` (`src/farmbench/engine/machinery-system.ts:300-310`); a saturated field keeps progressing and takes the mud wear premium instead of a pause (MT-02).
2. **The wear pass's "mud" test is a different metric.** `workWeatherContext` supplies `waterFraction = waterMm / fieldCapacityMm` (`machinery-system.ts:175-200`) and `weatherWearMultiplier` treats it as mud at >= 0.85 (`src/farmbench/engine/machinery.ts:218-241`), while trafficability uses PAW fraction/WFPS (`soil.ts:464-474`). A field saturated by WFPS can be below 0.85 of field capacity, so it is blocked by the gate but not muddy for wear - or muddy while still trafficable (MT-05).
3. **Three rejection vocabularies.** `FIELD_NOT_TRAFFICABLE` (planting), `TRAFFICABILITY` (work-window code), scheduler pause reasons and the machinery pause message are distinct (MT-03).

## Fixes

- Use one `fieldTrafficability(field, override)` helper returning `{ trafficable, reason, source }` everywhere, and pause the wear pass on `reason !== 'trafficable'` (with the override honoured).
- Derive the mud multiplier from the same WFPS/PAW basis as the gate (or publish both metrics and document why they differ).
- Standardize one rejection code (`FIELD_NOT_TRAFFICABLE`) with `reason` and `enablingTool` in every tool.
