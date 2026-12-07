# Government direct credit — entity audit

**Entity:** the government-guaranteed/direct credit product: calibrated cap and rate, commercial-denial gate, farm-plan and cash-flow evidence, processing lag and Night disbursement.
**Overall verdict:** **Partially functional**.
**Technical result:** the application path, state-bound cap/rate, denial authority, horizon guard and Night disbursement are real. The advertised guaranteed fallback is advisory only, the pending-duplicate guard is not a per-year guard, and `creditProductAvailable` is not the live authority.
**Economic result:** partially viable. A denied commercial applicant can use the denial record to obtain a capped, low-rate government loan, but the fallback does not pay and repeated same-product draws are possible after each disbursement settles.

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**.

## Documents
- [stage-1-product-identity.md](stage-1-product-identity.md)
- [stage-2-denial-gate.md](stage-2-denial-gate.md)
- [stage-3-plan-and-cash-flow-evidence.md](stage-3-plan-and-cash-flow-evidence.md)
- [stage-4-disbursement.md](stage-4-disbursement.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 0 High / 3 Medium / 2 Low
- [verification.md](verification.md)
