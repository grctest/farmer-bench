# Stage 4 — Decision reach

The gauge changes a real scouting read: the field pest advice path multiplies scouting noise by the
focus multiplier, and a gauge (catalog kind `field_sensor`) is in the pest/weed/stand focus set. It
also changes irrigation advice through the `soil_moisture` alias (stage 3).

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Scouting noise consumer | `field-work.ts:826-842` (`scoutingSensorMultiplier(infoNetwork?.sensors, 'pest', fieldId, current)`) | source-verified |
| Focus set for pest | `sensorKindsForFocus` `info-sensors.ts:212-214` (`['field_sensor']`) | source-verified |
| Noise perturbation | `field-work.ts:843-869` (`noiseFor` scales the observed components) | source-verified |
| Subscription stacking | `field-work.ts:836-840` | source-verified |
| Irrigation consumer | `sensor-irrigation.ts:171-173`; `schedule_irrigation` `crop-animal-expansion.ts:314-319` | source-verified |
| Gate path for irrigation | `field-work-irrigation-gates.ts:32-143`; `water-rights.ts:640-771` | source-verified |

## Trace

- Public action: field pest scouting/advice; `schedule_irrigation`.
- Handler: field-work and crop-animal-expansion entries.
- Engine mutation: scouting observation is advisory; irrigation queues a gated work order.
- Scheduler/Night: irrigation completion later.
- Persisted: scouting records / work orders.
- Observation: tighter pest observation; tighter moisture advice.
- Ledger/NAV: scouting fee and irrigation settlement downstream.
- Evidence: source-verified.

## Verdict

**Fully functional** for decision reach: a gauge measurably narrows a real scouting read and can
narrow irrigation advice. The irrigation reach is the scope issue RG-10, not a reach failure.
