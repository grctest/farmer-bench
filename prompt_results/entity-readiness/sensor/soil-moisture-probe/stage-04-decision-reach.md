# Stage 4 - Decision reach

`sensorIrrigationAdvice` emits an actionable millimetre target that
`checkIrrigationFeasibility` can accept, including no-right, burst-pipe and
saturated gates.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Advice tool | `schedule_irrigation` (field_work, `M/A/E`) | source-verified `src/farmbench/tools/registry/crop-animal-expansion.ts:293-355` |
| Advice authority | `sensorIrrigationAdvice` | source-verified `src/farmbench/engine/sensor-irrigation.ts:197-230` |
| Target | `fieldCapacity x 0.75`, deficit capped at 50 mm | source-verified `sensor-irrigation.ts:33-39`, `:212-221` |
| Work order | `createIrrigateWorkOrder(state, { fieldId, mm: advisedMm })` | source-verified `crop-animal-expansion.ts:324-335` |
| Gates | `assertIrrigationOrderGates` -> feasibility, failed assets, setback | source-verified `src/farmbench/tools/registry/field-work-irrigation-gates.ts:32-140` |
| Feasibility | `checkIrrigationFeasibility` (right, capacity, saturated soil) | source-verified `src/farmbench/engine/water-rights.ts:643` |
| No need | `NO_IRRIGATION_NEEDED` when advised is 0 | source-verified `crop-animal-expansion.ts:317-322` |
| Energy site | `FIELD_IS_ENERGY_SITE` | source-verified `crop-animal-expansion.ts:307-310` |
| Settlement | completion posts zone water, energy and cash | source-verified `src/farmbench/engine/water-rights.ts:1835`, `:1900-2034` |

## Trace

`schedule_irrigation` -> field exists and is not an energy site -> advice from
the noisy reading -> zero advice stops; otherwise a work order is created and
run through the feasibility/setback/failed-asset gates -> activation/completion
applies the pumped mm to soil water, the right's used volume, the zone
settlement and the utility ledger.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - probe narrows the band; a water right makes the pass feasible.
- Executed: **pass** - a real work order binds machine/operator.
- Effective: **pass** - the advised mm reaches the settled applied mm.
- Observable: **pass** - advice, order id and the gate's specific codes.
- Durable: **pass** - work order and water event persist.
