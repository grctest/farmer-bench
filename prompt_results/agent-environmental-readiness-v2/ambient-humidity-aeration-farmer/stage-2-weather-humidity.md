# Stage 2 — Weather humidity

Does `relativeHumidityForDay` actually vary with daily weather?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | part of `DailyWeather` (`src/farmbench/engine/weather.ts:443`) |
| Reachable | Yes | `dailyWeather` and observation paths |
| Executed | Yes | `relativeHumidityForDay` (`weather.ts:467-498`) |
| Effective | Yes | depends on diurnal range, mean temp, precipitation and a seeded anomaly |
| Observable | Yes | `relativeHumidityPct` |
| Settled/durable | N/A | derived per day |
| Repeatable/economical | Yes | own `humidity` RNG coordinate, deterministic |

## Trace

- `humidity = 78 - diurnalRange*1.2 - max(0, meanC-20)*1.5 + (precip>0?12:0) + anomaly`,
  anomaly = `(uniform(seed,'weather',day,'humidity',0)-0.5)*16`, clamped 30..98 (`weather.ts:488-497`).
- Consumed by `dailyWeather` (`weather.ts:443`), the aeration/storage air (`storage-logistics.ts:294-297`)
  and agronomy field context (`agronomy.ts:387`).

## What works

Humidity is a real, weather-derived, seeded quantity: wet days raise it, hot dry breezy days lower it,
and it is stable for replay.

## What is broken or missing

None found. The model is documented provisional (`weather.ts:461-465`) but is not a stub.

## Source symbols

`src/farmbench/engine/weather.ts#relativeHumidityForDay`. Evidence class: source-verified.
