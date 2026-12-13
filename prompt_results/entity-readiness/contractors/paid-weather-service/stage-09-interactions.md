# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Weather advice touches work windows, sensors and cash, not field or herd biology.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Work orders consume the forecast through the documented path | frost read / storm signal in `registry-work-orders.ts` | source-verified |
| No field/herd mutation by reading advice | `get_advice` writes infoNetwork, ledger, cash (and no inventory) | source-verified |
| Sensors raise fidelity | `weatherSensorMultiplier(info.sensors, current)` | source-verified |
| No hidden machine-capacity dependency | the advice handler reads no machinery capacity | source-verified |
| Reading a forecast does not mutate weather | `dailyWeather`/`forecastWeatherWithConfidence` are pure | source-verified |
| Frost gate scopes to the field crop | `frostHarvestGateForField` (`water-operations.ts:779-811`) | source-verified |

## Trace

Advice read -> persisted info -> work-order gate -> decision; cash fee -> ledger.

## Notes

- The advice informs decisions; it does not perform field operations.
