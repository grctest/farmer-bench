# Stage 5 — Payroll (seasonal hiring, v4)

Payroll accrual, penalties, comp premiums and claims settle real money; deadline visibility and premium precision improved only partly.

**Works (FIXED SH-7).** `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:45-94`) posts wages plus a workers-comp premium derived from the covered share of settled pay: `coveredShare = min(1, coveredPayCents / totalPayCents)` and `premiumCents = workersCompPremiumCents(round(amountCents * coveredShare))` (`:60-80`), replacing the old "any covered hand" boolean gate. Injury claims post through the Night pass.

**Still broken (SH-3).** The compounding wage bill is filtered out of `get_upcoming_obligations` and `Observation.cashFlow` once its stored due ordinal passes (`obligations-night.ts:63-75`), so the agent cannot see the overdue amount at the moment the deadline matters. **Fix.** Emit a live `payroll-now` item whenever `wagesPayableCents > 0`, regardless of the stored due date.
