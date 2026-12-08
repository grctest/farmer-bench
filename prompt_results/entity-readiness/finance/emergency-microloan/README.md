# Emergency microloan — entity audit

**Entity:** the capped emergency micro-credit draw, its 10-day flat period charge, due-day servicing and default consequences.
**Overall verdict:** original verdict **Not functional** -> enhanced verdict **Not functional** (unchanged; EM-01 still reproduces in current source).
**Technical result:** the draw, cap, unique-id, Night accrual and due-day servicing code exists and is wired, but `request_emergency_micro` refuses exactly the distressed farms it is meant to serve and allows solvent farms to draw.
**Economic result:** not viable as intended. A distressed farm cannot obtain the loan; a healthy farm can borrow at 8% per 10 days (≈292% APR) with capitalized interest - and the draw response's `annualEquivalentBps` discloses only 292 bps (2.92%), 100x too low (NEW-01).

**Enhancement pass:** 5 confirmed, 1 corrected (EM-05 Medium -> High), 0 invalidated, 1 new (NEW-01). Details in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**.

## Documents
- [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-periodic-interest.md](stage-3-periodic-interest.md)
- [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md)
- [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 1 Critical / 2 High / 4 Medium / 1 Low
- [verification.md](verification.md)
