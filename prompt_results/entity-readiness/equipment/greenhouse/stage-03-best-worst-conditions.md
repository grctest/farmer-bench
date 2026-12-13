# Stage 3 - Best and worst conditions

Verdict: **Partially functional** (source-verified). Finding G2-02.

## Claim under test

Best is a stable warm, humid, ventilated climate with adequate light/CO2 and low `greenhouseDiseaseFactor`; worst is a cold night, heat spike, sustained humidity, stuck vent or unchecked pest outbreak. `greenhouseDiseaseFactor` must rise from persisted humidity/temperature/wetness and actually reduce yield or quality; `advanceGreenhouseNight` must apply overnight temperature and disease progression; `buildObservation` must publish setpoints, current climate, disease pressure and the next tool before loss.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Humidity disease | `greenhouseDiseaseFactor` 215-232: 1 at/below 78% RH, rising to 2 above, minus up to 0.5 for beneficial releases | source-verified |
| Day/weather blend | `greenhouseDiseaseFactorForDay` 234-262 blends stored humidity with outside RH (vent 0.35, else 0.12) | source-verified |
| Settlement | `greenhouseSettlementDiseaseFactor` 265-290 adds `min(1, heatingLoad) * degreePressure * 0.25`, consumed in the agronomy yield math (`agronomy.ts` 1694-1701) | source-verified |
| Night progression | `advanceGreenhouseNight` 390-497: inside temperature from mode/setpoint/outside or fault, humidity drift, degree-hour integration, energy charge, fault roll/expiry | source-verified |
| Energy by weather | `greenhouseEnergyFactorForDay` 292-320: heating demand `(setpoint - outside)/10` capped at 1; vent demand similarly | source-verified |
| Status | tool `status` publishes mode, setpoint, humidity, target, degreeHours, stickyCount, releases, fault, `diseaseFactor` from `greenhouseDiseaseFactorForDay`, nextTool | source-verified |

## G2-02 (Medium): the published status disease factor omits the cold-night/degree-hour term that settlement applies

The status readout (`greenhouse.ts` 238-250) calls `greenhouseDiseaseFactorForDay` (humidity + weather only), while settlement calls `greenhouseSettlementDiseaseFactor`, which adds a heating-load x degree-hour term (up to +0.25). An agent watching status sees a lower disease pressure than the yield settlement will charge - exactly on cold heat-mode nights, when the extra term is largest. The stored-curve helper is deliberately kept as the published curve (`greenhouse-climate.ts` 265-275), but the observation is then not the settlement truth.

Fix: publish the settlement factor (or both, labelled) in `manage_greenhouse status`, and surface `degreeHours` pressure. Positive regression: a cold heating night shows the same factor in status and settlement. Negative: a mild vented night shows both equal at the humidity factor.

## Notes

- Humidity is the primary persisted driver; beneficial releases reduce the pressure up to 0.5.
- The heat-spike side is only weakly modelled: there is no upper-temperature crop-stress term (see G2-06).
