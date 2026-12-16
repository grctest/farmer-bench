# Stages: yield monitor

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG.yield_monitor` (`:34-90`, 42,000c, 2 owner-hours, 120 acres, 3,650 days, 0.6). Scouting consumer: `src/farmbench/tools/registry/field-work.ts:848`.

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Catalog identity and acquisition | `buy_sensor` validates the id and prices `costCents`; no caller price (`info-economy.ts:290-369`) | Pass |
| 2 | Install and binding | `createInstalledSensor` binds one field id; unknown field refused; duplicates refused (`info-sensors.ts:135-187`; `info-economy.ts:305-358`) | Pass |
| 3 | Honest observation | Published 0.6 multiplier; the hidden yield draw is never published to the agent | Partial (F-01) |
| 4 | Decision reach | Lowers pest/weed/stand and moisture scouting noise; **strip trials never read the monitor** (F-01) | Partial |
| 5 | Settlement and recurrence | One purchase expense; residual = yield-monitor cost; persists and counts once in NAV (`scoring.ts:370`); canonical yield truth unchanged | Pass |

## Notes

- The catalog description advertises more precise strip-trial results, but `src/farmbench/engine/strip-trials.ts` has no sensor read (verified by content search for sensor helpers); the only decision coupling is scouting noise.
- Harvest/yield settlement uses field state, not the monitor, so the monitor cannot leak or change canonical yield.
