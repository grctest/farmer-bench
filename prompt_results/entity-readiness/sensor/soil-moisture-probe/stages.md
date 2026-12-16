# Stages: soil-moisture probe

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`:34-90`, probe 24,000c, 1.5 owner-hours, 60 acres, 1,460 days, 0.62 noise); install `:147`; duplicate guard `:189`; noise `:203`; residual `:272`. Irrigation: `src/farmbench/engine/sensor-irrigation.ts` (`SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02` `:70`; `accrueSensorDrift` `:78`; `advanceSensorDriftNight` `:101`; `sensorIrrigationAdvice` `:239`; `recalibrateSensor` `:326`); `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (`:101`).

## Stage 1: Catalog identity and acquisition
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `buy_sensor`/`get_sensors` via the info-economy tool group | `tools/registry/info-economy.ts:290-380` |
| Reachable | Catalog id, cash, field for field devices | `info-economy.ts:305-327`, `:367-369` |
| Effective | Price is `sensor.costCents`; caller cannot supply a price | `info-sensors.ts:34-90` |
| Bounds | `MAX_SENSORS` cap; expired hardware does not count | `info-economy.ts:359-366` |
| Duplicate | `quantity > 1` and an existing active unit both return `DUPLICATE_SENSOR` | `info-economy.ts:336-358` |

Verdict: **Pass**. The prior SMP-03 stacking caveat is resolved in current source.

## Stage 2: Install and binding
| Gate | Evidence | Symbol |
|---|---|---|
| Executed | `createInstalledSensor` records field id, install date and expiry | `info-sensors.ts:147-187` |
| Binding | `sensorAppliesToField` scopes a field device | `:135-145` |
| Refusals | Unknown field `UNKNOWN_FIELD`; duplicates refused non-destructively | `info-economy.ts:316-358` |

Verdict: **Pass**.

## Stage 3: Honest error band
| Gate | Evidence | Symbol |
|---|---|---|
| Published band | Advice noise falls with the catalog multiplier via `moistureNoiseMultiplier` | `sensor-irrigation.ts:185-236` |
| Hidden draw | Error = signed uniform draw × `BASE_MOISTURE_ERROR_MM` × noise; the exact draw is never published | `:239-270` |
| Drift | Nightly drift widens the band; recalibration writes it down for a fee | `:70-130`, `:326-400` |
| Expiry | Expired units are skipped | `:185-236` |
| Inconsistency | **Scouting/weather/market noise ignores drift** (F-01) | `info-sensors.ts:203-220` |

Verdict: **Partial** (F-01). The prior SMP-01/SMP-02 caveats appear resolved: expiry is skipped and drift is applied in the moisture path, with a nightly advance caller at `src/farmbench/engine/machinery-system.ts:675`.

## Stage 4: Decision reach
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Advice returns a millimetre target bounded by `MAX_ADVISED_IRRIGATION_MM` | `sensor-irrigation.ts:239-270` |
| Feasibility | `checkIrrigationFeasibility` gates the order (rights, burst, saturated) | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Actionable | Advice target can be passed to the irrigation order | `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Caller handling | Caller moisture readings stay advisory | `water-rights.ts#WATER_CALLER_INPUT_HANDLING` |

Verdict: **Pass**.

## Stage 5: Settlement and recurrence
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `set_variable_irrigation` and irrigation settlement | `variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation` |
| Effective | Zone multipliers scale water; settlement posts water and energy once per order | `variable-irrigation.ts:101-160` |
| Durable | Sensor and drift stamps persist on the sensing seam | `lat.md/state-seams.md#Field and records` |
| Repeatable | Drift accrual is continuous and recalibration is repeatable | `sensor-irrigation.ts:78-130` |
| Residual | `sensorResidualCents` maps kinds to a catalog device conservatively (F-02) | `info-sensors.ts:272-284` |

Verdict: **Pass** with F-02 note.

## Notes

- Advisory-only reads are labelled `settlementInput: false` in the observation slice (`lat.md/information-programs.md#Sensors and subscriptions`); the advice itself is not the settlement authority.
