# Stages: rain gauge

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG.rain_gauge` (`:34-90`, 18,000c, 1 owner-hour, 80 acres, 1,825 days, 0.72). Focus map: `#sensorKindsForFocus` (`:222-234`). Scouting consumer: `src/farmbench/tools/registry/field-work.ts:848`.

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Catalog identity and acquisition | `buy_sensor` validates the id and prices `costCents`; no caller price (`info-economy.ts:290-369`) | Pass |
| 2 | Install and binding | `createInstalledSensor` binds one field id; unknown field `UNKNOWN_FIELD`; duplicate `DUPLICATE_SENSOR`; `quantity > 1` refused (`info-sensors.ts:135-187`; `info-economy.ts:305-358`) | Pass |
| 3 | Honest error band | `sensorNoiseMultiplier` uses the published 0.72; `sensorKindsForFocus` gives `field_sensor` for pest/weed/stand **and for moisture** (F-01) | Partial |
| 4 | Decision reach | Lowers scouting observation noise for spray/stand decisions through `scoutingSensorMultiplier` (`field-work.ts:848`) | Pass |
| 5 | Settlement and recurrence | One purchase expense; residual `sensorResidualCents('field_sensor')` = 18,000c; persists on the sensing seam and counts once in NAV (`scoring.ts:370`) | Pass |

## Notes

- A field device requires a field assignment (`info-economy.ts:305-315`).
- The gauge's error band is the static catalog value; drift does not reach it (shared with sensor-01 F-01).
