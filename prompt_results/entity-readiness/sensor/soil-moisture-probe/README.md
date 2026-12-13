# Soil-moisture probe readiness audit

Prompt: `prompts/plan-prompt/sensor-01-soil-moisture-probe.md`

Entity: `soil_moisture_probe` catalog row -> one purchased, field-bound sensor
whose published 0.62 noise band should narrow irrigation advice and feed a
once-only zone water/energy settlement.

- Fixed evidence setup: seed **42**, current ruleset, opening scenario
  "standard diversified farm", horizon **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes: **source-verified** only.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** Catalog -> purchase -> field
  binding -> noisy irrigation advice -> feasibility-gated work order -> zone
  water/energy settlement is a real, live chain, and the published 0.62 band is
  consumed by the advice. The maintenance half is not: drift accrues at Night
  but never reaches advice (the published band always wins over `accuracy`), the
  recovery named by the drift notice (`recalibrate_sensor`) is not a registered
  tool, and expired probes keep improving advice forever because the sensing
  mirror carries no expiry.
- **Economic result: Not demonstrated.** The 24,000c purchase is a cash ->
  asset transfer (holding NAV unchanged; 50% haircut only in the
  forced-liquidation basis). Any payoff rests on unmeasured advice quality, and
  a single `buy_sensor` call with `quantity` up to 10 can stack probes to the
  noise floor.

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md) | 1. Catalog identity and acquisition |
| [stage-02-install-binding.md](stage-02-install-binding.md) | 2. Install and binding |
| [stage-03-honest-error-band.md](stage-03-honest-error-band.md) | 3. Honest error band |
| [stage-04-decision-reach.md](stage-04-decision-reach.md) | 4. Decision reach |
| [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | 5. Settlement and recurrence |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 0 - Medium 3 - Low 2. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Catalog identity and acquisition | pass | pass | pass | partial | pass | pass | partially functional |
| 2 Install and binding | pass | pass | pass | partial | pass | partial | partially functional |
| 3 Honest error band | pass | pass | pass | partial | partial | pass | partially functional |
| 4 Decision reach | pass | pass | pass | pass | pass | pass | functional |
| 5 Settlement and recurrence | pass | pass | pass | pass | pass | pass | functional (Low cash drift) |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Catalog cost | 24,000c | `info-sensors.ts:51` | yes |
| Install hours | 1.5 | `info-sensors.ts:52` | yes |
| Coverage | 60 acres | `info-sensors.ts:53` | yes |
| Lifetime | 1,460 days | `info-sensors.ts:54` | yes |
| Noise multiplier | 0.62 | `info-sensors.ts:55` | yes |
| Advice consumes it | `publishedSensorNoiseMultiplier` | `sensor-irrigation.ts:187-191` | yes |
| Drift recovery tool | `recalibrate_sensor` | `sensor-irrigation.ts:86` | **no registered tool** (SMP-02) |
| Expiry in advice | none | `sensor-irrigation.ts:162-196`, `sensing-state.ts:17-43` | **no** (SMP-01) |
