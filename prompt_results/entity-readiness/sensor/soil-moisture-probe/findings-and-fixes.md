# Findings and fixes — `soil_moisture_probe`

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default farm with one field and no sensors, 365-day horizon; no runtime success claimed.

## SM-01 — No duplicate-install guard on the same field [Medium]

- **Evidence**: `tools/registry/info-economy.ts#buy_sensor:281–354` validates id, field existence, `MAX_SENSORS`, cash and owner hours, then appends `quantity` new installs with derived ids. Nothing checks for an existing active `soil_probe` on the named field.
- **Impact**: repeated purchases on one field stack noise multipliers (`sensorNoiseMultiplier` multiplies factors, floored at 0.15), inflating perceived accuracy beyond the published single-probe band and charging extra cash/owner hours. This is a hidden-state and economic-friction gap, not a price mint.
- **Exact fix**: in `tools/registry/info-economy.ts#buy_sensor`, add an `ALREADY_INSTALLED` rejection when an active `sensor.kind === 'soil_probe'` already covers `fieldId`; restrict `quantity > 1` to farm-wide devices.
- **Positive regression**: a second probe buy on the same field returns `ALREADY_INSTALLED` with unchanged cash, hours and sensors.
- **Negative regression**: a probe on a different field, or after the first expires, succeeds with a new unique id and one catalog charge.

## SM-02 — Two parallel sensor seams with separate noise helpers [Low]

- **Evidence**: `engine/info-sensors.ts` maintains `InstalledSensor` records with `noiseMultiplier` and `sensorNoiseMultiplier`/`scoutingSensorMultiplier`; `engine/state/sensing-state.ts` and `engine/sensor-irrigation.ts` maintain `SensorState` with `accuracy/drift` and `moistureNoiseMultiplier`. `tools/registry/info-records.ts#toSensorState:28–50` bridges them at purchase only.
- **Impact**: drift/outage updates on one seam are not reflected in the other, so scouting and irrigation advice can disagree about the same probe.
- **Exact fix**: make `toSensorState` the single bridge and have any drift/outage writer update both seams, or derive one seam from the other on read.
- **Positive regression**: an outage stamped on `SensorState` also reduces the scouting multiplier from `InstalledSensor`.
- **Negative regression**: a probe with no drift record produces identical accuracy in both readouts.

## SM-03 — `schedule_irrigation` proposes rather than settles [Low]

- **Evidence**: `tools/registry/crop-animal-expansion.ts#schedule_irrigation:311–329` creates a work order and returns `orderId`; water, energy and right usage post only at `engine/water-rights.ts#applyIrrigateCompletion`.
- **Impact**: an agent may read the mm advice as applied water. The chain is complete but requires the documented activation/completion step.
- **Exact fix**: include `enablingTool:'activate_work_order'` (and the order id) in the OK response, consistent with other proposal tools.
- **Positive regression**: the response names activation as the next tool and a later completion posts energy once.
- **Negative regression**: a rejected feasibility gate creates no work order and posts no cash.

## Verified-correct boundaries (not findings)

- `SENSOR_CATALOG` row, price, coverage, life and noise multiplier are catalog-derived; no caller price is read.
- `createInstalledSensor` rejects an unbound field device (`sensorAppliesToField`) and derives expiry from catalog lifetime.
- `sensorIrrigationAdvice` uses hidden moisture plus a bounded seeded error; exact truth is never disclosed.
- `checkIrrigationFeasibility` gates (no-right, acreage, limit, well capacity, burst, saturation, wilting point) are reachable from `schedule_irrigation`.
- `settleVariableIrrigation` post-zone water and energy once; `sensorResidualCents` prices the asset at or below cost.
- No dispatcher probe, fixed-seed 365-day run or second-season replay was executed; economic outcomes are **not verifiable**.
