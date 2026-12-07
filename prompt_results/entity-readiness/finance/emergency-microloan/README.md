# Emergency microloan — entity audit

**Entity:** the capped emergency micro-credit draw, its 10-day flat period charge, due-day servicing and default consequences.
**Overall verdict:** **Not functional** for the intended instrument (the distress gate is inverted); the mechanics around it are partially functional.
**Technical result:** the draw, cap, unique-id, Night accrual and due-day servicing code exists and is wired, but `request_emergency_micro` refuses exactly the distressed farms it is meant to serve and allows solvent farms to draw.
**Economic result:** not viable as intended. A distressed farm cannot obtain the loan; a healthy farm can borrow at 8% per 10 days (≈292% APR) with capitalized interest.

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**.

## Documents
- [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-periodic-interest.md](stage-3-periodic-interest.md)
- [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md)
- [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 1 Critical / 1 High / 3 Medium / 1 Low
- [verification.md](verification.md)
