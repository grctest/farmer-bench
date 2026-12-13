# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 0 - Medium 2 - Low 2.

---

## WST-01 (Medium) - A farm-wide station bought with an optional field id is silently demoted to that field

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/info-economy.ts:304-325` (field id
  accepted and persisted), `src/farmbench/engine/info-sensors.ts:117-127`
  (farm-wide device accepts any field), `:193-201` (band skips a field-bound
  sensor for farm-wide reads), `:234-239` (`weatherSensorMultiplier` passes
  `fieldId = null`).
- Why it matters: the station's `coverageAcres` is null, so no field id is
  required - but if the agent supplies one (the schema admits `field_id`), the
  installed record carries `fieldId`, and every farm-wide consumer
  (forecast confidence, imagery noise, advice noise) filters it out with
  `sensor.fieldId !== null && sensor.fieldId !== fieldId`. The purchase returns
  `OK` with no warning and 65,000c buys a station that improves nothing
  farm-wide.
- Exact fix: refuse a field id for farm-wide devices (or ignore and echo it) in
  `buy_sensor`, and normalise `createInstalledSensor` to `fieldId: null` when
  `coverageAcres === null`.
- Positive regression: buying the station with a `field_id` still yields a
  farm-wide record and `weatherSensorMultiplier < 1`.
- Negative regression: a field-bound probe bought with a field id still only
  applies to that field.

---

## WST-02 (Medium) - Station drift accrues at Night but never reaches the band, and the advertised recalibration does not exist

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/sensor-irrigation.ts:96-150` (drift),
  `:83-86` (`recalibrate_sensor` hint), `:286-340`, `:371-395` (unreachable
  recovery), `src/farmbench/engine/info-sensors.ts:185-201` (band reads the
  install-time noise, never the drifted mirror), `src/farmbench/engine/machinery-system.ts:690`
  (Night caller).
- Why it matters: `weather_station` is a recalibratable kind, so drift is
  stamped nightly on `state.sensors`, and the notice tells the agent to use
  `recalibrate_sensor` - a tool that is not registered anywhere. The info-seam
  band reads `InstalledSensor.noiseMultiplier`, copied once at install, so the
  drift can never widen it, and the implemented `recalibrateSensor` has no
  caller. The station therefore has an accruing, unrecoverable, unread state.
- Exact fix: map the drift mirror into the band
  (`noise * (1 + drift * k)` clamped) and register a `recalibrate_sensor` tool
  calling `sensorRecalibrationAction`.
- Positive regression: after drift accrues the band widens; after the priced
  recalibration it narrows and cash falls by 3,500c once.
- Negative regression: a fresh station keeps the published 0.5.

---

## WST-03 (Low) - Expired station still narrows irrigation advice

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/sensor-irrigation.ts:162-196`,
  `src/farmbench/engine/state/sensing-state.ts:17-43`.
- Why it matters: the `SensorState` mirror has no expiry and is never
  deactivated, so `moistureNoiseMultiplier` keeps counting an expired
  `weather_station` (and probes). The info-seam band is expiry-aware; this
  consumer is not. Shared root with SMP-01 (soil-moisture probe audit).
- Exact fix: carry expiry on the mirror and filter it in
  `moistureNoiseMultiplier`.
- Positive regression: an expired station no longer changes irrigation advice.
- Negative regression: an unexpired station still does.

---

## WST-04 (Low) - `get_sensors` residual readout reports catalog cost for expired stations

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/info-economy.ts:425-437` versus
  `src/farmbench/engine/scoring.ts:385-405`.
- Why it matters: `residualBySensorId` prices every record at
  `sensorDefinition(...).costCents`, including lifetime-expired ones that NAV
  carries at zero. An agent reading residual value is told an expired station is
  still worth 65,000c.
- Exact fix: reuse the NAV residual (lifetime-aware) for the readout, or label
  the field `catalogCostCents`.
- Positive regression: an expired station reports 0 residual.
- Negative regression: an active station still reports 65,000c.

---

## Summary

| id | severity | disposition |
|---|---|---|
| WST-01 | Medium | confirmed: farm-wide scope defeated by optional field id |
| WST-02 | Medium | confirmed: drift unreachable by the band; recovery unregistered |
| WST-03 | Low | shared root with SMP-01 |
| WST-04 | Low | new in this run: residual readout ignores expiry |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
