# Stages: farm weather station

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG.farm_weather_station` (`:34-90`, 65,000c, 4 owner-hours, farm-wide, 3,650 days, 0.5 noise). Multiplier: `#weatherSensorMultiplier` (`:252-257`). Consumers: `src/farmbench/tools/registry/info-advice.ts:547`, `src/farmbench/tools/registry/observe.ts:540`, `src/farmbench/engine/imagery.ts:171`.

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Catalog identity and acquisition | `buy_sensor` validates the id against `SENSOR_CATALOG` and prices `costCents`; no caller price (`tools/registry/info-economy.ts:290-369`) | Pass |
| 2 | Farm-wide binding | `createInstalledSensor` stores a null field scope for a farm-wide device; the handler nulls a caller field (`info-sensors.ts:147-187`; `info-economy.ts:330-335`); duplicates refused (`:336-358`) | Pass |
| 3 | Honest error band | `weatherSensorMultiplier` multiplies the catalog 0.5 for `weather_station` kind; the hidden weather draw is not published (`info-sensors.ts:203-220`, `:252-257`); residual = 65,000c (`:272-284`) | Partial (F-01) |
| 4 | Decision reach | Tightens weather forecast intervals in `info-advice` and `observe` and scales imagery noise (`info-advice.ts:192-196`, `:547`; `observe.ts:540`; `imagery.ts:171`) | Pass |
| 5 | Settlement and recurrence | One cash expense at purchase; persists on the sensing seam; NAV counts the residual once (`scoring.ts:370`); absent device leaves multiplier 1 and the catalog readout names `buy_sensor` | Pass |

## Notes

- `sensorKindsForFocus('moisture')` includes `weather_station`, so the station also lowers moisture-scouting noise (`:227-229`).
- Drift accrues for `weather_station` as a recalibratable kind (`sensor-irrigation.ts:275-283`) but does not reach `weatherSensorMultiplier` (F-01).
