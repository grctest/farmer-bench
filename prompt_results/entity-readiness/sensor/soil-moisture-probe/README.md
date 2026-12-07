# Soil-moisture probe (installed sensor) readiness audit

Entity: `soil_moisture_probe` catalog row → one purchased, field-bound `SensorState` whose published
0.62 noise band should narrow irrigation advice and feed a once-only zone-water/energy settlement.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Catalog→purchase→install→advice→work-order→zone
  settlement is a real, live chain. The maintenance/durability half is not: sensor drift and
  recalibration accuracy never reach advice, the advertised `recalibrate_sensor` tool does not exist,
  expired probes stay "active" for advice and NAV, and one purchase call can stack duplicate probes.
- Economic result: **Not demonstrated.** The 24,000¢ purchase is real and posts once, but NAV carries
  the probe at a 0.5 forced-liquidation haircut (`scoring.ts:811`), so the purchase is immediately
  worth 12,000¢ on the balance sheet. Any payoff rests on unmeasured advice quality; no committed
  artifact proves probe profitability.

Fixed evidence setup: seed **42**, current ruleset, opening scenario **"standard diversified farm"**,
horizon **365 days**. Runtime behaviour is **not re-probed** (no dispatcher probe authorized).

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md) — catalog row, `get_sensors`, `buy_sensor`, forged id/price.
- [stage-02-install-binding.md](stage-02-install-binding.md) — `createInstalledSensor`, field binding, duplicate installs.
- [stage-03-honest-error-band.md](stage-03-honest-error-band.md) — `publishedSensorNoiseMultiplier`, drift, recalibration.
- [stage-04-decision-reach.md](stage-04-decision-reach.md) — `sensorIrrigationAdvice` → `schedule_irrigation` → feasibility gates.
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) — zone settlement, cash/energy, NAV, year boundary.

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **2 High, 3 Medium, 2 Low** (0 Critical).
