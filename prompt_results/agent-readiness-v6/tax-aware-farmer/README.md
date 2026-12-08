# Tax-aware farmer - agentic readiness audit

Persona: a tax planner whose edge is elections - §179 expensing, bonus depreciation, MACRS
schedules and prepaid-expense caps to manage taxable income and filings without tripping
underpayment penalties - played for a full 365-day season through the public tool surface.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Enhancement pass: 4 confirmed, 2 corrected, 0 invalidated, 2 new findings. TX-51-C was re-graded
Medium -> High (the capital-gains reclassification is an exploitable tax shield) and TX-51-F's
stated tax consequence was corrected.

- **Technical result:** the tax tech tree is largely live. `get_tax_forms`/`get_tax_status`
  publish a state-derived position; `set_tax_election` records one election per crop year;
  `pay_estimated_tax` funds prepayments; `file_tax_return` enforces the day-300 window and
  once-per-year guard, settles prepayments/refunds and assesses unsupported deductions;
  `postUnderpaymentPenalty`, `taxAuditNight` and `propertyTaxNight` run at Night; `close_period`,
  `get_balance_sheet` and `get_cash_flow_statement` are registered. Defects keep it from
  fully functional: the tax-form prepaid line reads the wrong ledger account, property-tax
  installments post even when cash is short, and capital gains are recorded but never taxed
  (now High).
- **Economic result:** **not verifiable** from source. Elections, prepayments and penalties are
  real, but a profitable tax-timed season was not probed (no dispatcher probe authorized).

## Fixed evidence setup

- Seed: 42 (not re-probed)
- Ruleset: current ruleset in the workspace
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (source-only; no `bun test`, check chain, provider, or dispatcher).

## Stage documents

| # | Stage | Document | Result |
|---|-------|----------|--------|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Elections | [stage-2-elections.md](stage-2-elections.md) | Partially functional |
| 3 | Capital timing | [stage-3-capital-timing.md](stage-3-capital-timing.md) | Functional |
| 4 | Filings | [stage-4-filings.md](stage-4-filings.md) | Functional |
| 5 | Property tax and gains | [stage-5-property-tax-gains.md](stage-5-property-tax-gains.md) | Partially functional |
| 6 | Year-end | [stage-6-year-end.md](stage-6-year-end.md) | Functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (source) |

## Findings summary

Ranked detail in [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 5 |
