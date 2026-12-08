# Warehouse receipt on stored grain — entity audit

**Entity:** the warehouse-receipt instrument on a stored grain lot: receipt record, pledge, borrowing-base advance, sale guard, payoff/release and settlement.
**Overall verdict:** **Partially functional**.
**Technical result:** the full technical loop exists and is wired (receipt → eligible collateral → pledge → advance → sale guard → payoff → release → sale), but receipt scope is not restricted to stored grain and pledged lots can be consumed outside the guarded sale outlets.
**Economic result:** partially viable. The receipt unlocks a real 60% advance on lot value and the sale guard protects pledged grain at sale outlets, but collateral can be pledged on ineligible/non-grain lots and removed through feed/processing paths, so the lien is not an airtight lock.

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**; all findings are source-verified (or marked otherwise).

## Enhancement pass
- Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). The receipt -> advance -> pledge -> payoff -> release loop is still wired, but a new High finding shows several sale outlets settle pledged lots without the lien guard, so the "hard sale guard" is not yet universal.
- Findings: 5 original (4 confirmed, 1 corrected, 0 invalidated, 0 superseded) + 3 new = 8.
- Counts after enhancement: **0 Critical / 1 High / 3 Medium / 4 Low**.

## Documents
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-advance.md](stage-2-eligibility-and-advance.md)
- [stage-3-pledge.md](stage-3-pledge.md)
- [stage-4-sale-guard.md](stage-4-sale-guard.md)
- [stage-5-payoff-and-release.md](stage-5-payoff-and-release.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-settlement-nav-and-failure-modes.md](stage-7-settlement-nav-and-failure-modes.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 1 High / 3 Medium / 4 Low (after the enhancement pass)
- [verification.md](verification.md)
