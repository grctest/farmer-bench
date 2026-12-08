# Operating line of credit — FarmBench entity audit

**Entity:** `operating line` (Operating line, a revolving short-term credit line).
**Overall verdict:** **Partially functional** -> **Partially functional** (enhancement pass; verdict unchanged)
**Technical support:** Partially functional — draw, repay, Night interest accrual, day-275 rollover, covenant checks, lien/pledge gates, standing pricing and default memory are wired in current source. Observation of the line position itself and the interest bookkeeping are incomplete (see findings). The enhancement pass also found a permanent `no_new_debt` covenant marker and an inaccurate repayment echo.
**Economic result:** **Not evidenced.** No fixed-seed run was executed (a dispatcher probe is not authorized here), so no profitability claim is made. Only source-derived structure was checked.
**Runtime:** not re-probed.

**Enhancement pass:** 4 confirmed / 1 corrected / 0 invalidated / 2 new (all source-verified).

## Fixed evidence setup

- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Evidence is **source-verified** unless labelled otherwise. No `bun test`, check chain, model provider, lat CLI or harness was run.
- Semantic doc search was not used; design docs were read directly.

## Files

- [stage-1-3-terms-opening-pricing.md](stage-1-3-terms-opening-pricing.md) — identity/terms, opening & eligibility, pricing math.
- [stage-4-6-nightly-gates-standing.md](stage-4-6-nightly-gates-standing.md) — Nightly life/deadlines, cross-instrument gates, reputation.
- [stage-7-9-observation-failure-repeatability.md](stage-7-9-observation-failure-repeatability.md) — observation/alerts, failure modes, invariants & repeatability.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [verification.md](verification.md) — what was verified, what was not, queries, evidence-class summary.

## Shape of the instrument (source-verified)

- The line is not opened by a tool. `operatingLineCents` is part of the opening finance state and is only changed by the day-275 rollover freeze (`lender.ts:1126`). Drawing is `borrow_operating_line` (`tools/registry/finance.ts:329`) → `borrowOperatingLine` (`engine/finance.ts:273`); repayment is `repay_operating_line` (`tools/registry/finance.ts:437`) → `repayOperatingLine` (`engine/finance.ts:319`).
- Night pricing is `interestAccrualNight` (`engine/finance/lending-night.ts:71`): prime `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:783`) + rating spread + step-up + package spread, scaled by a lender-standing factor, then `accrueInterest` (`finance.ts:367`).
- Covenants, rollover, overdraft distress and failure finalization are the Night tail `covenantsNight` (`lending-night.ts:162`).
