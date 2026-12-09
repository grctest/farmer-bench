# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — High — `recalibrate_sensor` is advertised but not a registered tool

- Evidence class: source-verified.
- File/symbol: `SENSOR_RECALIBRATION_ENABLING_TOOL` `src/farmbench/engine/sensor-irrigation.ts:86`; notice `enablingTool` at `:142`; `sensorRecalibrationAction` `:371-391`; `recalibrateSensor` `:286-351`.
- Why: `advanceSensorDriftNight` (called at `src/farmbench/engine/machinery-system.ts:685`) emits `SENSOR_DRIFT_DUE` notices telling the agent to use `recalibrate_sensor`. `rg "recalibrate" src/farmbench` finds no tool entry by that name. `sensorRecalibrationAction` has no caller. The agent is sent to a dead end and cannot spend the priced 3,500 cents.
- Re-verified: the constant at `:86`, notice at `:142`, action at `:371-391` and `recalibrateSensor` at `:286-351` are unchanged; `rg recalibrate_sensor|sensorRecalibrationAction` returns only `sensor-irrigation.ts` and the `machinery-system.ts:685` drift caller (source-verified).
- Corrected detail: the original text said "the only registered recovery is `recalibrate_equipment` for machines". There is no `recalibrate_equipment` tool either. The registered machine tool is `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:113`), and the irrigation-calibration notice at `machinery-system.ts:1295-1304` names the non-existent `recalibrate_equipment`, a second phantom-tool hint of the same class.
- Exact fix: register a `recalibrate_sensor` tool in an info registry that takes `sensorId`, calls `sensorRecalibrationAction(state, sensorId)?.recalibrate(state, state.clock)`, and returns its result; or change the notice to point at an existing tool and remove the action. Also wire `sensorRecalibrationAction` into the `get_sensors` readout so the price is discoverable, and change the `IRRIGATION_UNCALIBRATED` message to name `calibrate_equipment`.
- Positive regression scenario: after enough Night ticks a drift notice appears, `recalibrate_sensor` succeeds, cash falls by 3,500, `drift` falls, and the next `get_sensors` shows the new drift.
- Negative regression scenario: an unknown or inactive sensor returns a clean error and no cash is charged; no notice names a nonexistent tool.

## F2 — High — Sensor drift and recalibration never change moisture advice

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:162-193`, fallback `:187-190`); `#advanceSensorDriftNight` (`:96-150`); `#recalibrateSensor` (`:286-351`).
- Why: The multiplier uses `publishedSensorNoiseMultiplier(sensor.sensorId) ?? ... sensor.accuracy`. Every catalog sensor has a published multiplier (`src/farmbench/engine/info-sensors.ts:101-105`), so the stored `accuracy` (which recalibration raises) and `drift` are never read for moisture advice. The drift loop that runs every Night (`machinery-system.ts:685`) therefore has no effect on `sensorIrrigationAdvice` (`sensor-irrigation.ts:203`), and the paid recovery is cosmetic.
- Re-verified: `sensor-irrigation.ts:187-190` still prefers the published value; all five catalog entries define `noiseMultiplier` (`info-sensors.ts:34-95`); `drift` is read only by `recalibrateSensor` (`:303`) and the drift loop (source-verified). Drift therefore changes no advice anywhere, not just moisture.
- Improved fix: anchor the formula so a freshly bought sensor with zero drift behaves exactly as today: e.g. keep `published` as the base and apply an explicit drift penalty plus a recalibration discount derived from a persisted field (`effective = clamp(published * (1 + drift) * recalibrationDiscount)`), where `recalibrationDiscount` starts at 1 and falls on each paid recalibration. The originally suggested `(1 - (1 - accuracy) * k)` term is risky: `accuracy` is initialized to `1 - published` (`info-records.ts:47`), so with k > 0 it would immediately beat the catalog value for every purchased sensor and change all existing advice, and `k` is unspecified. Add a unit test that drift > 0 raises the multiplier, recalibration lowers it, and drift 0 with no recalibration equals the catalog value.
- Positive regression scenario: same field/seed, drift 0 vs drift 0.4 gives a strictly larger `errorMm` and a different `advisedMm`; after recalibration the multiplier returns toward the drift-0 value.
- Negative regression scenario: with no sensors the multiplier is 1 and advice is unchanged; two sensors still stack with the 0.15 floor; a newly bought sensor's advice matches today's.

## F3 — Medium — Sensor-tightened forecasts do not reach the work-order gates

- Evidence class: source-verified.
- File/symbol: tightening only in `src/farmbench/tools/registry/observe.ts:557-568` and `src/farmbench/tools/registry/info-advice.ts:187-211`; direct calls at `src/farmbench/tools/registry-work-order-harvest.ts:220` and `src/farmbench/tools/registry/field-work-advisory.ts:198`.
- Why: An owned weather station narrows the band the agent sees, but the gates that decide whether work is allowed call `forecastWeatherWithConfidence` without the sensor multiplier. The paid fidelity does not change the actual decision.
- Re-verified: both cited direct calls exist (`registry-work-order-harvest.ts:220`, `field-work-advisory.ts:198`) (source-verified).
- Corrected scope: `rg forecastWeatherWithConfidence src/farmbench` also shows direct untightened calls at `info-advice.ts:129`, `observe-alerts.ts:1578`, `:1607`, `:1889`, `:2740` and `observe-views.ts:2374`. At least the harvest frost gate and the pest/frost alert paths are decision-relevant; the fix must enumerate them rather than only the two cited.
- Exact fix: pass the owned-sensor multiplier into the gate call sites (or expose a `forecastForDecision(state, seed, ...)` helper that applies `weatherSensorMultiplier`) so gates and reads share one tightened forecast.
- Positive regression scenario: with a weather station owned, a marginal forecast that previously blocked a work order now allows it (or vice versa) deterministically; without it the outcome is unchanged.
- Negative regression scenario: no sensor still yields the current gate behaviour.

## F4 — Low — `buildObservation` does not surface owned sensors, noise multipliers or the sensor NAV line

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts` infoView `:3025-3074`.
- Why: The status view lists subscriptions, advice reads and pending advice but no sensors, so the agent must know to call `get_sensors`/`get_info_value`; the sensor NAV line is only in settlement.
- Re-verified: `infoView` at `observe.ts:3025-3074` exposes `subscriptionIds`, `noiseMultiplier`, `coveredSourceIds`, `availableSubscriptions`, `adviceReads`, `pendingAdvice` and `enablingTool: 'get_advice'`, with no sensor block (source-verified).
- Exact fix: add `sensors: activeSensors(...)`, per-focus multipliers and `enablingTool: 'buy_sensor'` to infoView, mirroring the subscription block.
- Positive regression scenario: `get_observation` before and after a purchase shows the sensor and its multiplier change.
- Negative regression scenario: no sensors yields an empty list, not an error.

## F5 — Low — NAV keeps counting sensors past their information expiry

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`:233-240`); `SensorState` has no expiry and `active` is set true once in `src/farmbench/tools/registry/info-records.ts:28-51`.
- Why: `activeSensors` expires the info copy, but the sensing copy's `active` flag is never cleared, so residual capital is counted for the life of the run even after the device stops reporting.
- Re-verified: `sensorCapitalCents` at `scoring.ts:234-240` checks only `sensor.active`; `SensorState` (`sensing-state.ts:17-43`) has no expiry; `active: true` is written at `info-records.ts:49`; no `active: false` write exists for sensors (source-verified).
- Exact fix: carry `expiresYearIndex/Day` into `SensorState` and count only non-expired sensors, or prune `state.sensors` on the same clock as `info.sensors`. Do the same check in `moistureNoiseMultiplier` (`sensor-irrigation.ts:162-193`) so an expired probe stops affecting advice, not just NAV.
- Positive regression scenario: after the catalog lifetime, the sensor no longer contributes to `sensors` NAV and no longer affects advice.
- Negative regression scenario: an active sensor within its lifetime is still counted at its residual.

## Counts

- Critical: 0
- High: 2 (F1, F2)
- Medium: 2 (F3, NEW-01)
- Low: 2 (F4, F5)

## New findings (enhancement pass)

## NEW-01 - Medium - Drift notice fires every Night and floods the notice list

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/sensor-irrigation.ts:120-131` `advanceSensorDriftNight`, notice at `:135-147`
- Why: Once one day has elapsed since install or the last drift stamp, every Night adds `SENSOR_DRIFT_ACCRUAL_PER_DAY` (0.02) and `drift > before` is therefore true on every pass until drift saturates at 1. A `SENSOR_DRIFT_DUE` notice is emitted each time, with a day-unique id (`:137`), so one sensor produces about 50 notices over 50 nights regardless of whether any service is due. The notice list is bounded and actionability-ranked, so this crowds out real notices and tells the agent to service a sensor every single day.
- Exact fix: emit the notice only when drift crosses a published service threshold (e.g. 0.25) or when no unrecalibrated notice is outstanding for that sensor; use a stable per-sensor dedupe key and clear it on recalibration. Do not stamp `lastDriftYearIndex/Day` in a way that hides the threshold crossing.
- Positive regression scenario: with drift at 0.24 and one Night elapsed, exactly one notice appears (threshold crossed) and no second notice appears the next Night at 0.26.
- Negative regression scenario: a sensor already at drift 1 emits no further notices, and multiple sensors still each get at most one outstanding notice.

## Enhancement pass summary

- F1 - confirmed; corrected (the `recalibrate_equipment` parenthetical was wrong; the registered tool is `calibrate_equipment`) and scope extended to the irrigation notice.
- F2 - confirmed; fix needs improvement (anchor to the catalog baseline; the proposed accuracy term regresses existing advice).
- F3 - confirmed; scope corrected (more direct forecast call sites).
- F4 - confirmed; fix valid.
- F5 - confirmed; fix valid with the advice-consumer addition.
- NEW-01 - added (Medium, source-verified).
- Runtime: not re-probed; no dispatcher probe was authorized.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | High | OPEN | No `recalibrate_sensor` tool is registered (grep over `src/farmbench/tools` finds none) and `sensorRecalibrationAction` (`engine/sensor-irrigation.ts:371-391`) still has no caller, while the notice at `:142` names the phantom tool. |
| F2 | High | OPEN | `moistureNoiseMultiplier` still prefers `publishedSensorNoiseMultiplier` over stored accuracy/drift (`engine/sensor-irrigation.ts:187-190`), so the Night drift loop and paid recalibration still change no advice. |
| F3 | Medium | OPEN | Work-order/advice gates still call `forecastWeatherWithConfidence` directly without the owned-sensor multiplier: `tools/registry-work-order-harvest.ts:220`, `tools/registry/field-work-advisory.ts:198`, `tools/registry/info-advice.ts:129`. |
| F4 | Low | OPEN | The `infoView` block (`engine/observe.ts:3025-3074`) still lists subscriptions/advice only, with no owned-sensor or multiplier entry. |
| F5 | Low | OPEN | `sensorCapitalCents` still counts every `sensor.active` (`engine/scoring.ts:234-240`), `SensorState` still has no expiry (`engine/state/sensing-state.ts:17-43`), and no `active: false` write exists for sensors. |
| NEW-01 | Medium | OPEN | `advanceSensorDriftNight` still emits a day-unique `SENSOR_DRIFT_DUE` notice on every Night that drift increases (`engine/sensor-irrigation.ts:120-147`), flooding the bounded notice list. |
<!-- closure-pass:end -->
