# Vole pressure (vertebrate entity audit)

Entity: `vole` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:65-74`) - Voles, host crops alfalfa/corn/soybean, peak day 30, spread 120, vulnerable run days 0-365, 0.05 damage per animal-day.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour is **not re-probed** (no authorized dispatcher probe, no app/provider, no test suite). See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The profile, seeded pressure, threshold floor, live quality/yield damage path, the single `rodent_control` control, bounded observations, status, alerts and Night complaints are source-verified live. Defects: charged no-op scout (High); payback guard prices an 18% loss while the damage path can remove at most ~1.1% (High); hidden-pressure fallback and exact hidden damage factor in status/install (Medium).
- **Economic result: Not established as viable.** Vole is the strongest wildlife entity (`0.05/day`, soybean pest weight 0.22): a full-pressure season still removes at most 1.12% of soybean yield = 1,120 c/acre at 100,000, below the 1,400 c/acre `rodent_control`. The guard nevertheless computes 11,160 c/acre preventable. One seed cannot prove profitability; the bound is seed-independent.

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

Critical 0 | High 2 | Medium 1 | Low 7
