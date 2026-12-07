# Stage 5 — Advice fidelity

Does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens?

## Evidence Matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Advice consumes owned sensors | Yes | `sensorIrrigationAdvice(field, state.sensors, ...)` `src/farmbench/tools/registry/crop-animal-expansion.ts:314-319` |
| Noise falls with a probe/station | Yes | `moistureNoiseMultiplier` `src/farmbench/engine/sensor-irrigation.ts:162-193` |
| Recommendation can change | Yes | error scales `advisedMm` `sensor-irrigation.ts:211-218` |
| Advice reaches a real work order | Yes | `schedule_irrigation` `crop-animal-expansion.ts:296-346`, `createIrrigateWorkOrder` `:329` |
| Drift/recalibration changes this multiplier | **No** | published catalog value always wins `sensor-irrigation.ts:187-190` |

## Trace

- Tool/schema: `schedule_irrigation` (`crop-animal-expansion.ts:296`).
- Handler: `sensorIrrigationAdvice` then `assertIrrigationOrderGates` (`:327-334`).
- Engine mutation: a work order is created.
- Scheduler/Night caller: work-order scheduler.
- Observation/alert: `advice` echoed (`:339-344`).
- Source symbol: `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`.
- Evidence class: source-verified.

Verdict: Functional for the purchase-to-advice-to-order chain; the paid drift recovery is inert (F1/F2).
