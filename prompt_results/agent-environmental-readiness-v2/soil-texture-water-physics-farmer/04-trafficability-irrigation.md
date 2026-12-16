# Stage 4 - Trafficability and irrigation decisions

## What works (source-verified)

- Trafficability is texture-aware through soil water: `soilTrafficabilityReason`
  blocks work below 2 C or above the available-water/WFPS threshold, and
  clay soils sit at higher water content for the same fraction (FC 260 vs 120),
  so texture really changes work windows.
- Irrigation is capped by water rights, well flow and pumping energy:
  `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`,
  `#wellCapacityMm`, `#irrigationEnergyCostCents`, and the order-time gate
  `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
- `irrigate_field` is a zoned whole-field verb; variable-rate irrigation
  (`set_variable_irrigation`) and sensor advice
  (`src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`) exist.

## Gaps for an agent

- The irrigation feasibility probe and the texture water stress read are
  separate: no tool answers "for this field and texture, how many mm until
  stress, and how many can I deliver today?" (Medium decision-support gap).
- The sensor advice error depends on installed probes
  (`sensorIrrigationAdvice`), but the agent is not told the confidence of the
  hidden moisture estimate in the field readout (Low).

## Verdict

**Exposed and functional**: texture changes work windows, and irrigation is a real gated operation.
