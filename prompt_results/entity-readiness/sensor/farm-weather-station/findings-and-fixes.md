# Findings and fixes — farm weather station

Evidence frame: seed `'3'`, `standard` ruleset, default opening, 365-day horizon. All current statements are **source-verified**; no dispatcher probe or live provider was run.

## Open findings

**None.** No Critical, High, Medium, or Low finding is open in current source for this entity. Every applicable gate in section 3 of the prompt passes by source inspection, and the two caveats carried forward from the matching audit are resolved (below).

Severity ranking legend (from the prompt): Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. Counts: Critical 0 · High 0 · Medium 0 · Low 0.

## Resolved since prior audit

These were open in the prior/matching audit folder (historical) and are verified resolved in current source. They are recorded here with the fix that landed and a regression pair so they stay fixed.

### R-01 (was Medium / F-01) — Drift and recalibration did not reach the weather multiplier

- Historical claim: `sensorNoiseMultiplier`/`weatherSensorMultiplier` ignored the drift/accuracy curve that the moisture probe used, so a recalibration visit never tightened the station's weather band.
- Current source resolution: the weather/forecast/imagery band is now the shared **catalog** published multiplier — `info-sensors.ts#publishedSensorNoiseMultiplier` (`:101-105`) is consumed by `sensor-irrigation.ts#moistureNoiseMultiplier` (`:215`) — and the station multiplier is live in advice (`info-advice.ts:547`), observation (`observe.ts#get_weather_forecast:540`) and imagery (`imagery.ts:171`). The drift/recalibration curve is deliberately scoped to the irrigation advice seam (`state.sensors`), which is a real decision (`schedule_irrigation` → work order). This matches prompt note WST-01/WST-02/WST-03; not re-reported as open.
- Fix landed (exact symbols): `info-sensors.ts#publishedSensorNoiseMultiplier`, `info-sensors.ts#weatherSensorMultiplier`, `sensor-irrigation.ts#moistureNoiseMultiplier`.
- Positive regression: with an active `farm_weather_station`, `get_advice(weather)` error band, `get_weather_forecast` p10/p90 width and imagery noise are strictly smaller than with no station; after a priced recalibration, irrigation `advice.noiseMultiplier` is strictly smaller than before.
- Negative regression: with no station (and no subscription), the weather multiplier is exactly 1 and the catalog row still lists `buy_sensor` as the enabling tool; a forged `noiseMultiplier` argument to `buy_sensor` is ignored (no price/fidelity mint).

### R-02 (was Medium caveat) — Farm-wide station bought with a field id was demoted to that field

- Historical claim: supplying a field id when buying a farm-wide station silently turned it into a field-bound device.
- Current source resolution: `buy_sensor` forces `fieldScope = null` whenever `sensor.coverageAcres === null`, regardless of the caller's field id (`info-economy.ts:330-335`), and `toSensorState` omits `fieldId` when null (`info-records.ts:47`). The applied field id is validated but never used as scope; the installed record and mirror are both farm-wide.
- Fix landed (exact symbols): `info-economy.ts#infoEconomyToolEntries` (`buy_sensor` fieldScope), `info-records.ts#toSensorState`.
- Positive regression: buying `farm_weather_station` with a valid `fieldId` yields `get_sensors` rows with `fieldId: null` and `coverageAcres: null`, and the station still tightens weather advice farm-wide.
- Negative regression: a second active farm-wide station (whether or not a field id is supplied) is refused with `DUPLICATE_SENSOR` and state is unchanged; an unknown field id returns `UNKNOWN_FIELD` without posting cash.

### R-03 (was Medium caveat) — `recalibrate_sensor` was not registered

- Historical claim: the priced drift-recovery curve existed but no provider-visible tool invoked it, so the station's drift could never be paid down.
- Current source resolution: `recalibrate_sensor` is registered at order 46.75, domain `observe`, phase `M/A/E`, with an explicit closed `inputSchema` (`sensorId`, optional `sensor_id`) in `machinery-repair.ts:649-733`, exported via `repairToolEntries` → `machinery.ts:1608` → `TOOL_REGISTRY`. The handler delegates to `sensor-irrigation.ts#sensorRecalibrationAction` / `#recalibrateSensor` (`:326-400`, `:420-440`), which posts a single 3,500c `repairs`/`cash` ledger pair and writes `drift`/`accuracy` on the named installed sensor. `SENSOR_DRIFT_DUE` notices name the tool (`sensor-irrigation.ts:93`, `:147`).
- Fix landed (exact symbols): `tools/registry/machinery-repair.ts` (`recalibrate_sensor`), `engine/sensor-irrigation.ts#recalibrateSensor`, `#sensorRecalibrationAction`.
- Positive regression: after nightly drift accrual, calling `recalibrate_sensor` with the station's id lowers its `drift`, raises `accuracy`, posts one 3,500c debit, and tightens `schedule_irrigation` advice.
- Negative regression: an unknown id returns `NOT_FOUND`, an inactive/unsupported/expired sensor returns `PRECONDITION_FAILED` with a reason and enabling tool, and insufficient cash returns `INSUFFICIENT_CASH` — all with state unchanged and no ledger posting.

## Regression scenarios for the resolved fixes (summary)

| Fix | Positive scenario | Negative scenario |
|---|---|---|
| R-01 shared published band | Station present → weather advice band, forecast p10/p90 and imagery noise strictly tighten vs no station | No station → multiplier exactly 1; caller `noiseMultiplier` ignored |
| R-02 farm-wide scope | Buy station with a field id → installed fieldId/coverageAcres null, farm-wide benefit | Second active station → `DUPLICATE_SENSOR`; unknown field → `UNKNOWN_FIELD`, no cash |
| R-03 recalibration tool | Drifted station → paid recalibration lowers drift and tightens irrigation advice | Bad id/expired/inactive/low cash → specific non-destructive code, no posting |

## Method note

No test command, full check chain, live model provider, or dispatcher probe was run. Fixes are verified by reading current source and comparing against the historical claims in the target folder; no runtime success is claimed.
