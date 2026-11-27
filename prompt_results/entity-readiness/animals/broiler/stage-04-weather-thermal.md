# Stage 4 — Weather and thermal conditions (broiler)

Intent: heat reduces intake/gain and raises mortality; observation warns early; final carcass reflects stress.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Heat intake | runtime-probed + source-verified | `heatIntakeFactor:795-845` probe 38 °C = 0.7; live callers `livestock-tick.ts:236-237,739`, `livestock-husbandry.ts:214`. |
| Shelter/ventilation levers | source-verified | `airflowHours` adds up to 0.12 (`livestock-ration.ts:835-837`); `shelterThermalRelief`/`mitigateThermalLoad:861+`. |
| Observation | source-verified | `buildObservation:2280` + observe-alerts heat path; no dispatcher probe run. |
| Carcass impact | source-verified | gain multiplier flows through `advanceHerdForTick:663` to persisted weight; sale weight from state (`processorDeliveryAcceptance:738`). |

## Works / gaps
Thermal stress is numeric and carried to sale weight. No explicit "ventilation failure" rejection code was found; microclimate is a state input, not a hard gate.

## Fix / regression
Add `heatWindowDays` + `ventilationStatus` to observation. +: moderated heat → full intake; −: heatwave → intake 0.7 and lighter carcass.
