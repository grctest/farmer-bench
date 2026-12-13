# Crow pressure (vertebrate entity audit)

Entity: `crow` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:55-64`) - Crows, host crops corn/soybean/sunflower, peak day 200, spread 100, vulnerable run days 40-260, 0.025 damage per animal-day; plus the separate sunflower bird-exposure harvest path.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days (one season).
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour is **not re-probed**: no dispatcher probe was authorized, no app or model provider was run, and no test suite was executed. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Profile, seeded seasonal pressure, threshold floor, the live `wildlifeFieldFactor` quality path, `bird_netting` control, bounded observations, status, alerts, Night complaints and the sunflower bird-damage harvest settlement are source-verified live. Defects: charged no-op scout (High); payback guard prices an 18% loss the model cannot deliver and ignores the one crow path that can (High); hidden-pressure fallback in status/install (Medium); seasonal pressure 39 days past the damage window (Medium); the harvest bird-loss path is not driven by seeded crow pressure (Medium).
- **Economic result: Not established.** The pressure-based control economics cannot repay (max weighted quality loss ~0.51% at 2.5%/day), while the separate sunflower harvest path can save up to 30% of quantity plus a grade downgrade with netting - but the payback guard does not price that path. One seed cannot establish profitability.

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

Critical 0 | High 2 | Medium 3 | Low 5
