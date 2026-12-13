# Stage 5 - Settlement and recurrence

Purchase posts one cash payment, the station persists through the tick and year
boundary, and NAV counts it once while active with a visible enabling tool when
absent.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Purchase posting | cash credit, equipment debit (capitalised, not expensed) | source-verified `src/farmbench/tools/registry/info-economy.ts:377-382` |
| NAV inclusion | `sensorCapitalCents` sums active, unexpired catalog cost | source-verified `src/farmbench/engine/scoring.ts:385-405`, `:849` |
| NAV haircut | 0.5 in the forced-liquidation basis, 1 in the holding basis | source-verified `scoring.ts` `FORCED_LIQUIDATION_HAIRCUTS` (`sensors: 0.5`), `RAW_HAIRCUTS` |
| Expiry | catalog lifetime checked against the clock | source-verified `scoring.ts:391-404` |
| Enabling tool when absent | catalog pricing exposes `enablingTool: 'buy_sensor'` | source-verified `src/farmbench/tools/registry/info-value.ts:170-180` |
| Persistence | info record plus `state.sensors` mirror | source-verified `info-economy.ts:383-394` |
| Year boundary | absolute dates, no year reset | source-verified `info-sensors.ts:144-153`, `scoring.ts:391-404` |
| Residual readout | `get_sensors.residualBySensorId` = catalog cost, no expiry check | source-verified `info-economy.ts:425-437` |
| Cap | `MAX_SENSORS = 40` counts expired entries too | source-verified `info-economy.ts:111`, `:344-349` |

## Trace

`buy_sensor` posts cash to the equipment account and appends records; NAV prices
each active sensor at catalog cost until its lifetime date passes; `get_sensors`
and the information-economy readout disclose the catalog and `buy_sensor` as the
enabling tool.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass** - one posting per unit.
- Effective: **pass** - NAV counts the station once and drops it at expiry.
- Observable: **pass** with a Low drift (WST-04): the residual readout still reports
  the full catalog cost for expired stations that NAV no longer carries.
- Durable: **pass** - records persist; the lifetime check is date-based.

## Shared-owner notes (not separate findings)

- The irrigation band (`sensor-irrigation.ts:162-196`) reads the `SensorState`
  mirror, which carries no expiry, so an expired station still narrows
  irrigation advice. Root cause filed as SMP-01 in the soil-moisture probe audit
  (same owner); recorded here as WST-03.
- Expired entries permanently consume `MAX_SENSORS` (root filed as SMP-04).
