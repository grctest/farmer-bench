# Peach orchard block (`peach`) - FarmBench entity audit

Overall verdict: **Partially functional**. Technical support: **supported** for establishment, training, pruning, thinning, NAV and removal; harvest, grade and sale are implemented but cannot be reached inside a 365-day run because the bearing age is 3 years. Economic result: **no in-horizon return** - this is a multi-year capital/NAV play, not a one-season earner.

Entity facts (source-verified in `PERENNIAL_PROFILES`): 800 chill hours, dormancy 350-60, thinning 90-150, bearing at 3 years, 1,500,000c/acre establishment, 15,000 lb/acre at 50c/lb, biennial strength 0.12.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour was **not re-probed** (no dispatcher probe was authorized).

## Files

- [Identity, catalog exclusion and discovery](stage-01-identity.md) - verdict: Fully functional
- [Establishment and block creation](stage-02-establishment.md) - verdict: Fully functional
- [Training system and crop load](stage-03-training-crop-load.md) - verdict: Partially functional
- [Dormant pruning and annual work](stage-04-pruning.md) - verdict: Partially functional
- [Multi-year maturation and the bearing gate](stage-05-bearing-gate.md) - verdict: Fully functional
- [Yield factor mechanics](stage-06-yield-factor.md) - verdict: Fully functional
- [Harvest and grade](stage-07-harvest-grade.md) - verdict: Fully functional in source; not reachable in a 365-day run
- [Sale and outlet gates](stage-08-sale-outlets.md) - verdict: Partially functional
- [NAV, value and removal](stage-09-nav-removal.md) - verdict: Partially functional
- [Alerts and observation](stage-10-alerts-observation.md) - verdict: Partially functional
- [Failure modes and recovery](stage-11-failure-recovery.md) - verdict: Fully functional
- [Profit, invariants and repeatability](stage-12-profit-invariants.md) - verdict: Partially functional
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0, High 0, Medium 5, Low 7 (see findings-and-fixes.md).

## Enhancement pass

Verdict: **Partially functional** (unchanged; no stage verdict changed).

Re-verified against current source: of the 12 original findings, 10 confirmed, 1 corrected (`L-06` scope), 1 invalidated (`L-08` - monthly structure wear does touch `PERENNIAL-` structures), and 2 new findings added (`NEW-01`, `NEW-02`). Counts: 10 confirmed / 1 corrected / 1 invalidated / 2 new. Runtime not re-probed (no dispatcher probe authorized); all dispositions are source-verified.
