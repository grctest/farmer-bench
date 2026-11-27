# Stage 7 — NAV scoring

Does `sensorCapitalCents` bucket capital at settlement — and at the right value?

## Intent (docs)

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth; `scoreFarmRun` scores opening vs terminal on a policy-selected basis and always carries both bases; `computeDetailedNav` breaks the mark into named buckets; `FORCED_LIQUIDATION_HAIRCUTS` prices liquidation. `lat.md/glossary.md#State and scoring` defines NAV/basis/haircut. `lat.md/agent-readiness.md#Post-v2 remediation pass` records that "NAV buckets for automation/sensor/water-right capital" were added — i.e., bucket existence was the remediation goal.

## Reality (code + probe)

**The bucket is live and correctly wired.** `src/farmbench/engine/scoring.ts:142-148` `sensorCapitalCents(state)` sums `SENSOR_RESIDUAL_CENTS[sensor.kind]` over `state.sensors` where `sensor.active`. It is called at `:211` in `collectRawSums`, which feeds `computeNav` (`:322`), `forcedLiquidationBreakdown` (via the same raw sums with haircuts), and `scoreFarmRun` (`:436`). `FORCED_LIQUIDATION_HAIRCUTS.sensors = 0.5` (`:355`). So the capital is **not** lost at settlement: the 365-day probe shows a terminal sensor bucket of 225,000¢ holding and 112,500¢ forced.

**The bucket's values are miscalibrated against what the agent pays.** `SENSOR_RESIDUAL_CENTS` (`:113-123`) is:

| kind | residual ¢ | JSON catalog cost ¢ | `buy_sensor` price ¢ |
|---|---|---|---|
| `soil_moisture` / `soil_probe` | 45,000 | 45,000 (soil_moisture_probe) | 18,000 (rain_gauge→soil_moisture) / 24,000 (soil probe) |
| `weather_station` | 180,000 | 180,000 | 65,000 |
| `yield_monitor` | 220,000 | 220,000 | 42,000 |
| `imagery` (market_terminal maps here) | 50,000 | — | 12,000 |

The residual table is a copy of the **JSON sensor catalog costs**, while `buy_sensor` debits the **hardcoded `SENSOR_CATALOG` prices**. Probe (`probe-nav-mint.ts`, all `--seed 1`):

| sensor | cash debit | NAV sensor bucket (holding) | holding NAV delta | forced bucket (×0.5) |
|---|---|---|---|---|
| rain_gauge | 18,000 | 45,000 | **+27,000** | 22,500 |
| soil_moisture_probe | 24,000 | 45,000 | **+21,000** | 22,500 |
| yield_monitor | 42,000 | 220,000 | **+178,000** | 110,000 |
| farm_weather_station | 65,000 | 180,000 | **+115,000** | 90,000 |
| market_terminal | 12,000 | 50,000 | **+38,000** | 25,000 |

Every purchase increases holding NAV; four of five still increase NAV even at the 0.5 forced-liquidation haircut. With `MAX_SENSORS = 40` and quantity up to 10 (`info-economy.ts:94,269`), an agent can buy 40 yield monitors for 1,680,000¢ and add 8,800,000¢ of holding NAV — a +7,120,000¢ (~$71,200) book gain with no productive change. The 365-day A/B shows exactly this: profit rises from `-857,876¢` to `-721,876¢` (+136,000¢ = 225,000¢ bucket − 89,000¢ cash) purely from the two sensors' mispriced capital.

This inverts the earlier remediation intent: a bucket exists, but its valuation is an exploitable score mint rather than a neutral residual. `lat.md/design-decisions.md#Gameability resistance` ("remove free wins") is violated.

## Verdict

Partly works: capital is bucketed, survives a full season, and receives the correct haircut. Broken: the bucket is priced from a different catalog than purchases, making sensor buying NAV-accretive on every tested seed-1 case. This is the single most serious finding. See findings F1, F2, F7.
