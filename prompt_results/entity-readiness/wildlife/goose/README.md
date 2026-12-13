# Goose pressure (vertebrate entity audit)

Entity: `goose` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:45-54`) - Geese, host crops corn/soybean/wheat, peak day 120, spread 90, vulnerable run days 0-150, 0.03 damage per animal-day.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`: grid and zones on), opening scenario "standard diversified farm", horizon 365 days (one season), second season only as a source-level repeatability argument.
- Evidence classes: **source-verified** (read from current source), **committed-artifact** (prior report / lat.md prose), **historical** (prior audit), **runtime-probed** (none).
- Runtime behaviour is **not re-probed**: no dispatcher probe was authorized, no app or model provider was run, and no test suite was executed. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The profile, seeded seasonal pressure, economic threshold floor, the live `wildlifeFieldFactor` damage path into persisted crop quality/yield, the four controls, bounded observations, status reads, alerts and the Night neighbour-complaint path are all source-verified live. Defects: scouting can charge cash and claim activation while recording nothing (High); the payback guard and the damage path disagree by an order of magnitude (High); the status/install surface can publish un-noised hidden pressure (Medium); seasonal pressure runs 59 days past the damage window (Medium).
- **Economic result: Not established as viable, and source arithmetic is negative.** A fully pressured goose season can remove at most ~0.67% of corn/soybean/wheat yield through the weighted quality index; at the published 100,000 c/acre crop value that is below the cheapest goose control (900 c/acre repellent). One seed does not establish profitability either way, but the upper bound is source-derived, not seed-dependent.

## Documents

- [stage-01-identity-profile.md](stage-01-identity-profile.md) - identity, profile and published constants.
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md) - seeded seasonal curve and reproducibility.
- [stage-03-economic-threshold.md](stage-03-economic-threshold.md) - threshold floor and purchase guard.
- [stage-04-damage-path.md](stage-04-damage-path.md) - `wildlifeFieldFactor` into persisted yield.
- [stage-05-controls.md](stage-05-controls.md) - control catalogue, install, habituation, cap.
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md) - sightings, status, alerts, complaints.
- [stage-07-failure-recovery.md](stage-07-failure-recovery.md) - rejection and recovery paths.
- [stage-08-economics-invariants-repeatability.md](stage-08-economics-invariants-repeatability.md) - payback arithmetic, invariants, second season.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with fixes and regressions.
- [verification.md](verification.md) - sources read, evidence classes, limits.

## Finding counts

Critical 0 | High 2 | Medium 2 | Low 5
