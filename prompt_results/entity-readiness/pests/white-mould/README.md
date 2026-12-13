# white_mould entity audit

Entity: `white_mould` (`src/farmbench/engine/pests.ts:392-406`) - soybean white mould, disease, host soybean, 5/28 °C, 380 degree-days, leaf-wetness threshold 16 h, action 0.2, 2,800 c/acre control, 0.55 efficacy, 0.22 max loss, susceptible stages flowering/grain_fill.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm" (soybean block), horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour **not re-probed**: no dispatcher probe, no app/provider, no test suite. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Profile, weather-driven infection pressure, persisted stand telemetry, harvest disease factor, quality-path loss, same-mode resistance, threshold alert and spray gates are source-verified live. Defects: no soybean fungicide window (Medium); the agent-visible scouting pressure is a generic seeded scalar rather than white-mould infection pressure, and the persisted infection pressure is last-tick (zeroed at mature stage), so harvest disease settlement can vanish (Medium); harvest profile resolution can fall back to the 0.25 default instead of white mould's 0.22 (Medium). Low: pest economics metadata is not a settlement input, advisory helpers, profile cost, alert value/guild.
- **Economic result: Not established.** No fixed-seed season was run. At full infection pressure the disease band (0.22) can cost more than the 2,800 c/acre-labeled spray, but wetness and stage decide whether pressure is ever that high, and the harvest-settlement gaps make the realized number unreliable. One seed cannot establish profitability.

## Documents

- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-pressure-infection.md](stage-02-pressure-infection.md)
- [stage-03-advisory-only-trap.md](stage-03-advisory-only-trap.md)
- [stage-04-live-settlement.md](stage-04-live-settlement.md)
- [stage-05-threshold-treatment.md](stage-05-threshold-treatment.md)
- [stage-06-crop-loss-quality.md](stage-06-crop-loss-quality.md)
- [stage-07-resistance.md](stage-07-resistance.md)
- [stage-08-beneficial-wildlife.md](stage-08-beneficial-wildlife.md)
- [stage-09-observation-alerts.md](stage-09-observation-alerts.md)
- [stage-10-failure-recovery.md](stage-10-failure-recovery.md)
- [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 | High 0 | Medium 3 | Low 5
