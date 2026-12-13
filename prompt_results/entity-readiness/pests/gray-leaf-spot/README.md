# gray_leaf_spot entity audit

Entity: `gray_leaf_spot` (`src/farmbench/engine/pests.ts:377-391`) - disease, hosts corn/corn_early, 10/30 °C, 480 degree-days, leaf-wetness threshold 12 h, action 0.22, 3,000 c/acre control, 0.65 efficacy, 0.18 max loss, susceptible stages vegetative/flowering/grain_fill.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm" (corn block), horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour **not re-probed**: no dispatcher probe, no app/provider, no test suite. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Profile, weather-driven infection pressure persisted on the stand, disease yield factor at harvest, quality-path loss, same-mode resistance, threshold alert and spray gates are source-verified live. Defects: harvest disease loss can be priced with the wrong profile (Medium); degree-day band is advisory (Low); alert collapses guilds (Low); no corn fungicide window despite a three-stage disease (Low); profile cost is advisory (Low); pressure is a one-day value (Low).
- **Economic result: Not established.** No fixed-seed season was run. Source arithmetic: at infection pressure 1 and 0.18 max loss a season-long infection costs up to 18% of yield, so a 3,000 c/acre spray can be justified; but infection pressure is weather-dependent and the harvest pricing defect can distort the settled value. One seed cannot establish profitability.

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

Critical 0 | High 0 | Medium 1 | Low 5
