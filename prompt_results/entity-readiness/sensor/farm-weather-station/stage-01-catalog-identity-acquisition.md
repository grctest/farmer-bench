# Stage 1 - Catalog identity and acquisition

The `farm_weather_station` row with its accuracy, price and focuses is exposed
through `get_sensors` and `buy_sensor`; a caller-forged id or price is rejected.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Catalog authority | `SENSOR_CATALOG` | source-verified `src/farmbench/engine/info-sensors.ts:34-95` |
| Station row | weather_station, 65,000c, 4 h, farm-wide, 3,650 d, 0.5 | source-verified `info-sensors.ts:72-82` |
| Lookup | `sensorDefinition` throws for unknown ids | source-verified `info-sensors.ts:106-112` |
| Buy tool | `buy_sensor` (observe, `*`) | source-verified `src/farmbench/tools/registry/info-economy.ts:274-400` |
| Unknown id | `UNKNOWN_ID` plus available ids | source-verified `info-economy.ts:287-294` |
| Caller price | no price argument is read | source-verified `info-economy.ts:282-398` |
| Cash and hours | 65,000c x quantity and 4 h x quantity from the catalog | source-verified `info-economy.ts:351-372` |
| Read tool | `get_sensors` lists active/expired, catalogue and residuals | source-verified `info-economy.ts:414-440` |
| Focuses | `sensorKindsForFocus` gives the kind for each focus | source-verified `info-sensors.ts:205-216` |

## Trace

`buy_sensor` -> catalog definition by id (price, hours, coverage, lifetime,
noise) -> quantity/field validation -> duplicate and cap gates -> cash and owner
hours -> install records. Nothing the caller supplies sets price or accuracy.

## Gates

- Exposed: **pass** - one entry each for buy and read.
- Reachable: **pass** - cash plus owner hours.
- Executed: **pass** - real cash and hour postings.
- Effective: **pass** - the catalog is the single price/accuracy authority.
- Observable: **pass** - catalog and residual readout.
- Durable: **pass** - records persist.
