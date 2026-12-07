# Stage 3 — Honest error band

The published band is honest: advice error is `(draw*2-1) * 12 mm * noise`, and `noise` comes from the
catalog's published multiplier, never from the hidden moisture value. The defect is on the
maintenance side: because the published multiplier always exists, the sensor's `drift` and
`accuracy` fields are never used by advice, so the live Night drift accrual and the priced
recalibration curve are invisible to the decision.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Published multiplier authority | `publishedSensorNoiseMultiplier` `info-sensors.ts:101-105` | source-verified |
| Advice noise source | `moistureNoiseMultiplier` `sensor-irrigation.ts:162-193`, esp. `187-189`: `published ?? clamp(accuracy)` | source-verified |
| Error formula (published band, hidden truth only as base) | `sensorIrrigationAdvice` `sensor-irrigation.ts:197-226` (`errorMm` 211, `observedMoistureMm` 212) | source-verified |
| Drift generation | `accrueSensorDrift` `sensor-irrigation.ts:71-80`; `SENSOR_DRIFT_ACCRUAL_PER_DAY = 0.02` `63` | source-verified |
| Drift Night caller | `advanceSensorDriftNight` `sensor-irrigation.ts:96-150`; called `machinery-system.ts:685` under `clock.phase === 'night'` | source-verified |
| Recalibration curve | `sensorRecalibrationEffect` `sensor-irrigation.ts:241-254`; `recalibrateSensor` `286-351` | source-verified |
| Recalibration reachability | `SENSOR_RECALIBRATION_ENABLING_TOOL = 'recalibrate_sensor'` `86`; no registry entry anywhere (grep `recalibrate_sensor` in `src`) | source-verified |
| Observation-side handle | `sensorRecalibrationAction` `371-391`; no caller in `src` | source-verified |

## Trace

- Public action: `schedule_irrigation { fieldId }` (advice read); `buy_sensor`.
- Handler: `crop-animal-expansion.ts:293-347` calls `sensorIrrigationAdvice(field, state.sensors, ...)`.
- Engine mutation: none in advice (read-only).
- Scheduler/Night: `advanceSensorDriftNight` writes `drift`, `lastDrift*` and a `SENSOR_DRIFT_DUE`
  notice whose `enablingTool` is the unregistered `recalibrate_sensor` (`sensor-irrigation.ts:135-148`).
- Persisted state/invariants: `drift` and `accuracy` are unit-interval checked
  (`invariants-sensing-marketing-water.ts:102-103`).
- Observation/alert: drift notice names an enabling tool that cannot be called.
- Ledger/NAV: recalibration would post 3,500¢ to repairs/cash (`sensor-irrigation.ts:310-326`), but no
  tool reaches it.
- Evidence class: source-verified.

## Verdict

**Partially functional.** The honest-band requirement passes; the drift/recalibration loop fails both
"Effective" and "Observable and recoverable". Findings SMP-01 (High) and SMP-02 (High).
