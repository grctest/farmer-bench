# Stage 4 — Trafficability and irrigation decisions

**Verdict: TRAFFICABILITY FUNCTIONAL; IRRIGATION TIMING ADVISORY.**

- `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:462-472`) blocks work when `plantAvailableWaterFraction >= 0.85` (`TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`:400) or `fieldWaterFilledPoreSpace >= 0.75` (`TRAFFICABILITY_MAX_WFPS`:408); frozen < 2 °C is a separate gate. `agronomy.ts:955-970` applies it with tile and flood overrides. Texture changes when these thresholds are crossed through its water-holding capacity.
- Irrigation timing is exposed through `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice` (stage weights peak 1.5 at corn flowering, `lat.md/land-water.md#Irrigation timing`) and the `get_field_status` water-budget view (`lat.md/land-water.md#Irrigation timing`); order-time feasibility is gated by `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts`).
- **Gap:** because texture-limited infiltration is bypassed (stage 2), irrigation need computed from a sandy vs clay field converges after rainfall — the agent's texture-based irrigation reasoning is not fully realized in the water pool. `src/farmbench/engine/soil.ts#waterStress` is a read-only proxy (`agronomy.ts:1435` legacy field), not the settlement multiplier.

Design intent: `lat.md/land-water.md#Water rights`, `#Irrigation timing`; `lat.md/weather.md#Work windows`.
