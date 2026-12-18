# Stage 4 - Trafficability and irrigation decisions

## What works (source-verified)

- Trafficability is texture-aware through live soil water.
  `src/farmbench/engine/soil.ts#soilTrafficabilityReason` refuses frozen soil
  (<2 C), or available water >= 0.85 or WFPS >= 0.75
  (`TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `TRAFFICABILITY_MAX_WFPS`,
  lines 404-476), and `src/farmbench/engine/agronomy.ts` lines 1457-1472 write
  the live `trafficable` flag (with a tile-reopens-field relief) on every tick.
  Clay and sand sit at the same fraction with different absolute mm, so
  texture changes the water held at the same gate.
- Irrigation is a real, gated operation: `#checkIrrigationFeasibility`
  (`src/farmbench/engine/water-rights.ts` lines 718-860) checks burst pipe,
  water right, soil saturation, below-wilting with no stand, acreage, annual
  remaining and well capacity; `#applyIrrigateCompletion` (lines 1726-2090)
  books right usage, energy and cash, writes soil water (clamped at field
  capacity), settles zones, and records notices for capacity clamps,
  over-application, caller input and pivot uniformity.
  `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`
  is the shared order-time gate for `irrigate_field`, `schedule_irrigation`
  and `schedule_fertigation`.
- Variable-rate irrigation is real per zone
  (`src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`,
  `#settleVariableIrrigation`), and sensor advice now returns an explicit
  `confidencePct` and `noiseMultiplier`
  (`src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, lines
  239-268) - the previous report's sensor-confidence Low is resolved.

## Gaps for an agent

- **Irrigation can create water.** `deliveryFactor = stageWeight x
  uniformityFactor x setback.efficacy` (`water-rights.ts` lines 1888-1904).
  `IRRIGATION_STAGE_WEIGHTS` peaks at 1.5 (line 911-924) and VRI factors at
  1.5, so the soil can gain up to 2.25x the mm that is pumped and charged to
  the right and electricity. The comment says this is deliberate ("soil gains
  the effective mm"), but it breaks the water balance (new M7).
- `get_field_status` publishes texture, water mm, WFPS and the trafficability
  reason but not field capacity, wilting point, available water or the
  available-water fraction (`observability.ts` lines 589-600, 634-640); the
  turn observation does publish FC/WP (new L8).
- The irrigation-need readout is split: `get_water_status` estimates crop
  demand to field capacity with stage weights (`water.ts` lines 127-151),
  `fieldWaterBudgetView` publishes rights/well/window advice, and
  `irrigationWindowForField` publishes the stage window - but nothing answers
  "mm until stress, and mm deliverable today" for a field (old stage-4 Medium,
  still a decision-support gap).
- `lat.md/weather.md#Work windows` (line 80) still describes a "~95%
  field-capacity wet threshold" while the code gates at 0.85 available water
  and 0.75 WFPS (new L9).
- The capacity-clamp, over-application and caller-input notices accompany real
  state changes, but an order can complete with `appliedMm <= 1e-9` and only a
  notice plus a possible `irrigation_allocation` violation
  (`water-rights.ts` lines 1854, 2082-2089), so a booked pass can deliver no
  water while the agent sees only notice text.

## Verdict

**Exposed and functional**: texture changes work windows and irrigation is a
real gated operation with settlement. The main correctness gap is that the
delivery multiplier can exceed 1; the main observation gap is that the field
status tool omits the texture water limits.

Sources: `lat.md/land-water.md#Water rights`, `#Irrigation timing`;
`lat.md/weather.md#Work windows`.
