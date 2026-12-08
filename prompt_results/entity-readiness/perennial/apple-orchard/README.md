# Apple orchard block (`apple`) - FarmBench entity audit

Overall verdict: **Partially functional**. Technical support: **supported** for establishment, training, pruning, thinning, NAV and removal; harvest, grade and sale are implemented but cannot be reached inside a 365-day run because the bearing age is 4 years. Economic result: **no in-horizon return** - this is a multi-year capital/NAV play, not a one-season earner.

Enhancement pass: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Counts: 10 confirmed / 1 corrected / 1 invalidated / 1 new. The invalidated finding is L-08 (PERENNIAL structures do wear in the Night pass); the new finding is the dead `chillHours` profile field. Details in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

Entity facts (source-verified in `PERENNIAL_PROFILES`): 900 chill hours, dormancy 350-70, thinning 100-160, bearing at 4 years, 1,800,000c/acre establishment, 20,000 lb/acre at 45c/lb, biennial strength 0.18.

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

Critical 0, High 0, Medium 4, Low 8 (see findings-and-fixes.md). Enhancement pass: one Low (L-08) invalidated and one new Low added, so the totals are unchanged.
