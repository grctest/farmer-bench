# Constraint 2 — Sensing

**Verdict: Partial.** Sensing tools are reachable and the dedicated sensor channel honestly withholds hidden truth, but the base observation publishes the exact soil water for free, and well testing is a near-useless paid action.

## Intent (design docs)

- `lat.md/land-water.md#Farm utilities` — `sensorIrrigationAdvice` "proposes a pass from a bounded, seeded reading of field moisture whose error shrinks when an active soil probe is installed; the exact hidden moisture is never published."
- `lat.md/precision-agronomy.md#Scouting`, `#Soil testing`, `#Variable rate` — paid information reduces uncertainty and drives prescriptions.
- `lat.md/crops.md#Precision imagery and decision support` — imagery yields noisy moisture/vigour estimates with hidden truth never published; fresh readings drive per-zone irrigation multipliers.
- `lat.md/information-programs.md#Sensors and subscriptions` — sensor hardware and subscriptions reduce noise on signals.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `sensorIrrigationAdvice` | `src/farmbench/engine/sensor-irrigation.ts:64-94` | Returns `{advisedMm, observedMoistureMm, noiseMultiplier, confidencePct}`; `observedMoistureMm = field.soil.waterMm + bounded seeded error` (lines 78-79); no exact truth field. |
| `moistureNoiseMultiplier` | `sensor-irrigation.ts:31-61` | Tightens error only for active `soil_probe`/`soil_moisture`/`weather_station` sensors; `BASE_MOISTURE_ERROR_MM=12` (line 17). |
| `variableIrrigationFactor` / `setVariableIrrigation` | `src/farmbench/engine/variable-irrigation.ts:20-26,29-57` | **Mean** of per-zone factors, clamped `[0.5,1.5]`; set validates zone ids against `field.managementZones` (lines 40-52). |
| `applyImageryPrescription` | `src/farmbench/engine/imagery.ts:207-254` | Requires `field.managementZones.length > 0` (lines 226-227), returns bare `PRECONDITION_FAILED` with no enabling tool; writes VRI multipliers (lines 231-236). |
| `buildObservation` field rows | `src/farmbench/engine/observe.ts:529-540` | Publishes `soilWaterMm: field.soil.waterMm` **verbatim** at line 537 — the exact hidden moisture the sensor doc says is never published. |
| `test_well` | `src/farmbench/tools/registry/water.ts:146-213` | Charges a flat 25,000¢; `condition: Math.min(100, condition+5)` (line 191) with no decay path; records `lastTest*`. |
| `soil_test` `precision_grid` | `src/farmbench/tools/registry/field-work.ts` (handler) | Creates `managementZones` (Z1..Z3), which is the only route to VRI/prescriptions under `standard`. |
| `buy_sensor` / `subscribe` | `src/farmbench/engine/info-sensors.ts:119,161` | Hardware/subscription multipliers only reach paid advice/scouting; `scout_field` uses a fixed ±12% noise and accepts no noise multiplier (v2 PA-17). |

## Runtime evidence (seed 1, no provider)

`probe-pure.ts`:

```
sensorIrrigationAdvice no-sensor = {"advisedMm":2,"observedMoistureMm":27.7,"noiseMultiplier":1,"confidencePct":0}
hidden truth soil.waterMm = 25
variableIrrigationFactor none = 1
variableIrrigationFactor mean = 1.1
```

`probe-main.ts`:

```
OBS soilWaterMm/opps = {"soilWaterMm":[140],"opportunities":["manage_poultry","plant_field","send_to_processing","manage_livestock"]}
test_well => OK :: {"well":{...,"condition":100,"lastTestYearIndex":0,"lastTestDay":1},"costCents":25000}
order_imagery => OK :: {"orderId":"IMG-F-001-0-1-1","costCents":90000}
scout_field => NO_CROP :: {"fieldId":"F-001","reason":"nothing to scout on bare ground"}
```

`probe3.ts`:

```
soil_test => OK :: {"testId":"ST-F-001-0-2-1","samplingMode":"precision_grid",...}
zones = ["Z1","Z2","Z3"]
set_variable_irrigation => OK :: {"rates":[{"zoneId":"Z1","factor":1.2},...]}
VRI = [{"zoneId":"Z1","factor":1.2},{"zoneId":"Z2","factor":1.2},{"zoneId":"Z3","factor":1.2}]
```

## What held / what did not

- **Held:** the sensor channel is honest — no `truth` key is published, and a no-sensor reading deviates from truth (27.7 vs 25 mm) with 0% confidence, exactly as designed. Imagery and VRI are reachable once a `soil_test` `precision_grid` creates zones (the tool failure path is a real, non-crashing `PRECONDITION_FAILED`). Hidden-truth leaks through `get_advice` and `scout_field` were fixed in earlier remediation (v2 PA-1/PA-8).
- **Did not hold:** the agent can read the exact `soilWaterMm` for every field in `get_observation` / `get_field_status`, so paying for a soil probe to reduce moisture uncertainty is unnecessary for a dryland planner — the "hidden truth never published" premise is only true of `sensorIrrigationAdvice`, not the base observation. `test_well` charges 25,000¢ for at most +5 condition and never reveals a capacity measurement the agent could use (at 100 condition it is pure cost). Per-zone factors collapse to a whole-field mean (v2 PA-5), so imagery prescriptions cannot actually vary water by zone.

**Cross-classification:** *guarded* for honest sensor advice; *partial* for end-to-end sensing usefulness. See [findings-and-fixes.md](findings-and-fixes.md) F6/F7.
