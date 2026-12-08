# Farm weather station (installed sensor) readiness audit

Entity: `farm_weather_station` catalog row → one purchased, farm-wide `SensorState` whose published
0.5 noise band should tighten weather/forecast reads, imagery and moisture advice.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Acquisition, farm-wide install, honest published band
  and real forecast/imagery/advice reach all work. The station can be silently narrowed by passing a
  `field_id` at purchase, drift/recalibration never reach any read, the advertised
  `recalibrate_sensor` tool does not exist, and expiry is not durable for advice/NAV.
- Economic result: **Not demonstrated.** 65,000¢ is posted once, but NAV carries the station at a 0.5
  forced-liquidation haircut (`scoring.ts:811`), i.e. 32,500¢ immediately. The value of tighter
  forecasts is unmeasured; no committed artifact proves station profitability.

Fixed evidence setup: seed **42**, current ruleset, opening scenario **"standard diversified farm"**,
horizon **365 days**. Runtime behaviour is **not re-probed**.

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md)
- [stage-02-farm-wide-binding.md](stage-02-farm-wide-binding.md)
- [stage-03-honest-error-band.md](stage-03-honest-error-band.md)
- [stage-04-decision-reach.md](stage-04-decision-reach.md)
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **3 High, 2 Medium, 2 Low** (0 Critical).

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Counts: confirmed 7 · corrected 0 · invalidated 0 · new 0. WST-10..WST-16 were all re-derived from
current source (`info-sensors.ts`, `info-economy.ts`, `sensor-irrigation.ts`, `info-records.ts`,
`scoring.ts`). WST-11's fix is marked "needs improvement": drift lives on `state.sensors`, while
`sensorNoiseMultiplier` reads `info.sensors`, so the drift can never reach the weather/scouting band
without a mapping change. WST-13/WST-14/WST-15 duplicate MT-02/MT-06/MT-04 and RG-11/RG-12/RG-14 -
fix once in the shared sensor owner.
