# Stages at a glance — farm weather station

All current claims are **source-verified**; no runtime re-probe. Evidence frame: seed `'3'`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). See the [README](README.md) for the index and [findings-and-fixes.md](findings-and-fixes.md) for detail.

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Catalog identity and acquisition | [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md) | Pass |
| 2 | Farm-wide binding | [stage-2-farm-wide-binding.md](stage-2-farm-wide-binding.md) | Pass |
| 3 | Honest error band | [stage-3-honest-error-band.md](stage-3-honest-error-band.md) | Pass |
| 4 | Decision reach | [stage-4-decision-reach.md](stage-4-decision-reach.md) | Pass |
| 5 | Settlement and recurrence | [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md) | Pass |

## Key current-source facts

- Catalog row: `info-sensors.ts#SENSOR_CATALOG.farm_weather_station` (`:72-82`) — 65,000c, 4 owner-hours, `coverageAcres: null`, 3,650-day life, 0.5 noise.
- Published band: `#publishedSensorNoiseMultiplier` (`:101-105`), `#weatherSensorMultiplier` (`:252-257`), `#sensorNoiseMultiplier` (`:203-220`, floor 0.15).
- Residual: `#sensorResidualCents` (`:272-284`) = 65,000c; NAV via `scoring.ts#sensorCapitalCents` (`:361-381`, `:817`).
- Consumers: `info-advice.ts:547`, `observe.ts#get_weather_forecast:540`, `imagery.ts:171`, `scout_field_visit` (`info-economy.ts:679`), `schedule_irrigation` (`crop-animal-expansion.ts:312`), `sensor-irrigation.ts#moistureNoiseMultiplier:215`.
- Recalibration: `machinery-repair.ts:652` (`recalibrate_sensor`, phase `M/A/E`) → `sensor-irrigation.ts#recalibrateSensor:326`; nightly drift `machinery-system.ts:682`.
- No field demotion: `buy_sensor` forces `fieldScope = null` for a farm-wide device (`info-economy.ts:330-335`); `toSensorState` omits `fieldId` when null (`info-records.ts:47`).
