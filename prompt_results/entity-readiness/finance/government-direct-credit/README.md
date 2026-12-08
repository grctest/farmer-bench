# Government direct credit — entity audit

**Entity:** the government-guaranteed/direct credit product: calibrated cap and rate, commercial-denial gate, farm-plan and cash-flow evidence, processing lag and Night disbursement.
**Overall verdict:** **Partially functional** -> **Partially functional** (enhancement pass re-verified; verdict unchanged).
**Technical result:** the application path, state-bound cap/rate, denial authority, horizon guard and Night disbursement are real. The advertised guaranteed fallback is advisory only, the pending-duplicate guard is not a per-year guard, and `creditProductAvailable` is not the live authority. New in the enhancement pass: `get_credit_status` evaluates the filing/denial-screen prerequisites differently from `request_credit`, the refusal payload can name two different fallback products, and the guaranteed product's advertised rate/cap are not what disburses.
**Economic result:** partially viable. A denied commercial applicant can use the denial record to obtain a capped, low-rate government loan, but the fallback does not pay and repeated same-product draws are possible after each disbursement settles.

**Fixed evidence setup:** seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days. Runtime behaviour is **not re-probed**.

**Enhancement pass:** 5 confirmed / 0 corrected / 0 invalidated / 3 new. Every original finding was re-derived from current source; the three new findings are source-verified in the same area (observation parity, fallback identity, guaranteed terms).

## Documents
- [stage-1-product-identity.md](stage-1-product-identity.md)
- [stage-2-denial-gate.md](stage-2-denial-gate.md)
- [stage-3-plan-and-cash-flow-evidence.md](stage-3-plan-and-cash-flow-evidence.md)
- [stage-4-disbursement.md](stage-4-disbursement.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 0 High / 3 Medium / 2 Low (original) -> 0 Critical / 0 High / 5 Medium / 3 Low (enhanced)
- [verification.md](verification.md)
