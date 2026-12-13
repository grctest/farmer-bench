# Rabbit pressure (vertebrate entity audit)

Entity: `rabbit` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:75-84`) - Rabbits, host crops alfalfa/soybean/wheat, peak day 60, spread 110, vulnerable run days 0-90, 0.035 damage per animal-day.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour is **not re-probed** (no authorized dispatcher probe, no app/provider, no test suite). See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Profile, seeded pressure, threshold floor, live quality/yield damage path, the sole `repellent` control, bounded observations, status, alerts and Night complaints are source-verified live. Defects: charged no-op scout (High); payback guard prices 18% while the damage path can remove at most ~0.78% (High); hidden-pressure fallback and exact hidden damage factor (Medium); seasonal pressure 79 days past the damage window (Medium); the only control is 30-day, multi-target and decays to ~11% efficacy, so covering the 90-day window needs three purchases (Medium).
- **Economic result: Not established as viable.** Maximum rabbit season loss on soybean is `1 - 0.965^0.22 = 0.78%` = 780 c/acre at 100,000; one repellent costs 900 c/acre and three cover the window at 2,700. The guard computes 6,840 c/acre preventable. One seed cannot establish profitability; the bound is seed-independent.

## Documents

- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-economic-threshold.md](stage-03-economic-threshold.md)
- [stage-04-damage-path.md](stage-04-damage-path.md)
- [stage-05-controls.md](stage-05-controls.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-recovery.md](stage-07-failure-recovery.md)
- [stage-08-economics-invariants-repeatability.md](stage-08-economics-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 | High 2 | Medium 3 | Low 6
