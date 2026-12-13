# Farm weather station readiness audit

Prompt: `prompts/plan-prompt/sensor-02-farm-weather-station.md`

Entity: `farm_weather_station` catalog row -> one purchased, farm-wide station
whose published 0.5 noise band should tighten weather/forecast reads, imagery
and moisture advice, and whose value is counted once in NAV.

- Fixed evidence setup: seed **42**, current ruleset, opening scenario
  "standard diversified farm", horizon **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes: **source-verified** only.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** Acquisition is catalog-priced and
  farm-wide install needs no field; the 0.5 band is consumed by forecast
  confidence, imagery noise and advice noise; NAV counts the station once and
  expires it. But the station can be silently demoted to a single field by
  passing an optional `field_id`, drift accrues at Night yet never reaches the
  band (and the advertised `recalibrate_sensor` recovery is not registered),
  and the irrigation consumer ignores expiry.
- **Economic result: Not demonstrated.** The 65,000c purchase is a cash ->
  asset transfer; the station carries 65,000c in holding NAV until expiry and
  32,500c in the forced-liquidation basis. The value of tighter forecasts is
  unmeasured.

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md) | 1. Catalog identity and acquisition |
| [stage-02-farm-wide-binding.md](stage-02-farm-wide-binding.md) | 2. Farm-wide binding |
| [stage-03-honest-error-band.md](stage-03-honest-error-band.md) | 3. Honest error band |
| [stage-04-decision-reach.md](stage-04-decision-reach.md) | 4. Decision reach |
| [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | 5. Settlement and recurrence |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 0 - Medium 2 - Low 2. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Catalog identity and acquisition | pass | pass | pass | pass | pass | pass | functional |
| 2 Farm-wide binding | pass | pass | pass | partial | pass | pass | partially functional |
| 3 Honest error band | pass | pass | pass | partial | partial | pass | partially functional |
| 4 Decision reach | pass | pass | pass | pass | pass | pass | functional |
| 5 Settlement and recurrence | pass | pass | pass | pass | pass | pass | functional (Low readout drift) |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Catalog cost | 65,000c | `info-sensors.ts:75` | yes |
| Install hours | 4 | `info-sensors.ts:76` | yes |
| Coverage | farm-wide (`null`) | `info-sensors.ts:77` | yes |
| Lifetime | 3,650 days | `info-sensors.ts:78` | yes |
| Noise multiplier | 0.5 | `info-sensors.ts:79` | yes |
| Weather band consumer | `weatherSensorMultiplier` | `info-sensors.ts:234-239` | yes |
| Focus kind list | moisture includes weather_station | `info-sensors.ts:205-216` | yes |
| Drift recovery tool | `recalibrate_sensor` | `sensor-irrigation.ts:86` | **no registered tool** |
