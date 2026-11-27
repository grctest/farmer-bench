# `soil_moisture_probe` installed sensor — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, purchase/install/field binding, published noise band, actionability through `schedule_irrigation`, feasibility gates and once-only per-zone settlement are wired. Gaps: no duplicate-install guard and two parallel sensor-state seams with separate noise helpers. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; economics are source-derived only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: default farm with one field and no installed sensors, horizon 365 days / 1460 ticks. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** design docs; **runtime-probed** none; **historical** prior audits not used for status.

## Verified loop

- `SENSOR_CATALOG` row `soil_moisture_probe`: 24,000¢, 1.5 owner-hours, 60-acre coverage, 1,460-day life, `noiseMultiplier 0.62` — `engine/info-sensors.ts:48–58`.
- `get_sensors` publishes the active/expired installs and full catalog (`tools/registry/info-economy.ts:381–402`); `buy_sensor` validates catalog id, field assignment, field existence, quantity 1–10, `MAX_SENSORS`, cash and owner hours, then posts cash and creates installed records (`info-economy.ts:259–375`).
- `createInstalledSensor` (`engine/info-sensors.ts:119–142`) binds one field and derives expiry from the catalog lifetime; `sensorAppliesToField` (line 111) rejects an unbound field device.
- `sensorNoiseMultiplier` (info-sensors.ts:161) multiplies catalog noise factors with a 0.15 floor; `toSensorState` (`tools/registry/info-records.ts:28–50`) maps `noiseMultiplier → accuracy = 1 − noiseMultiplier`, which `moistureNoiseMultiplier` (`engine/sensor-irrigation.ts:31–61`) turns into the irrigation error band.
- `sensorIrrigationAdvice` (sensor-irrigation.ts:65–95) adds seeded bounded error to hidden moisture and returns an integer mm target; `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts:280–330`) passes it through `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:32–108`, which calls `checkIrrigationFeasibility`) and creates a work order.
- `settleVariableIrrigation` (`engine/variable-irrigation.ts:99–126`) writes per-zone water; `applyIrrigateCompletion` (`engine/water-rights.ts:1077+`) posts water, energy and right usage once. `sensorResidualCents` (`info-sensors.ts:224–235`) is used by `engine/scoring.ts:236` at or below purchase cost.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| SM-01 | Medium | No duplicate-install guard: repeated buys on the same field stack noise multipliers |
| SM-02 | Low | Two parallel sensor seams (`installedSensors` vs `state.sensors`) with separate noise helpers |
| SM-03 | Low | `schedule_irrigation` proposes a work order; settlement requires a separate completion path |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-acquisition.md](stage-01-catalog-acquisition.md) | PASS |
| 2 | [stage-02-install-binding.md](stage-02-install-binding.md) | PARTIAL (SM-01) |
| 3 | [stage-03-error-band.md](stage-03-error-band.md) | PASS |
| 4 | [stage-04-decision-reach.md](stage-04-decision-reach.md) | PASS with SM-02/SM-03 |
| 5 | [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
