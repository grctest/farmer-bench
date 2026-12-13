# soybean_aphid entity audit

Entity: `soybean_aphid` (`src/farmbench/engine/pests.ts:363-376`) - insect, host soybean, 8/30 °C, 420 degree-days, action 0.18, 2,200 c/acre control, 0.8 efficacy, 0.2 max loss, susceptible stages vegetative/flowering.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm" (soybean block), horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour **not re-probed**: no dispatcher probe, no app/provider, no test suite. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Profile, seeded live pressure, quality floor, two aphid-targeting beneficials (lady beetle, lacewing), same-mode resistance, threshold alert and spray gates are source-verified live. Defects: harvest settlement prices the aphid profile against disease pressure (Medium); the threshold alert consumes a single max-of-guilds scalar and can fire from non-pest scouting reads (Low); degree-day helpers remain advisory (Low); profile treatment cost is advisory (Low).
- **Economic result: Not established.** No fixed-seed season was run. Source arithmetic: the 0.20 max-loss floor dominates the pressure band; at soybean pest weight 0.22 a full season at the floor costs up to `1 - 0.8^0.22 = 4.8%` of yield (~4,800 c/acre at 100,000), so a 2,200 c/acre spray is plausibly justified, but no run establishes it and the harvest attribution defect can distort the reported net.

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

Critical 0 | High 0 | Medium 1 | Low 4
