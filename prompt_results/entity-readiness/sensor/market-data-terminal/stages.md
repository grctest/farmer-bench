# Stages: market data terminal

All rows `source-verified`. No runtime probe. Catalog: `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG.market_terminal` (`:34-90`, 12,000c, 0.5 owner-hours, farm-wide, 1,825 days, 0.7). Multiplier: `#marketSensorMultiplier` (`:259-265`). Consumer: `src/farmbench/tools/registry/info-advice.ts:549`, `:774`.

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Catalog identity and acquisition | `buy_sensor` validates the id and prices `costCents`; no caller price (`info-economy.ts:290-369`) | Pass |
| 2 | Farm-wide install | Null field scope even if a field is passed; duplicates refused (`info-sensors.ts:147-199`; `info-economy.ts:330-358`) | Pass |
| 3 | Noise reduction authority | `marketSensorMultiplier` applies only to `market_terminal` kind; the hidden price draw is not published; drift is ignored (F-01) | Partial |
| 4 | Decision reach | Tightens price-advice intervals in `info-advice` (`:192-196`, `:547-549`, `:774`), so a report-day or basis sale decision sees a narrower band | Pass |
| 5 | Settlement and recurrence | One purchase expense; residual `sensorResidualCents('imagery'|'market_terminal')`; persists and counts once in NAV; no price authority | Pass |

## Notes

- The terminal never sets a price: quotes and settlement remain engine authorities (`lat.md/events-markets.md#Markets and prices`).
- The advice band is advisory and labelled as such (`lat.md/information-programs.md#Sensors and subscriptions`).
