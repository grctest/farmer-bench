# Stage 7 - Profit and repeatability

Persona reconciles tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt and terminal NAV. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed**, so the economic result is *not established by a run*; the arithmetic is source-derived.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Estimated payments | `prepaid_taxes`/`cash` (`finance-tax.ts:71-83`) | cash out, prepaid asset |
| Return settlement | `taxes`/`prepaid_taxes` then `taxes`/`cash` or cash/`prepaid_taxes` refund (`finance-tax.ts:261-320`) | cash out/in |
| Unsupported-deduction assessment | inside `payable` (`finance-tax.ts:221-241,296-320`) | cash out |
| Underpayment penalty | `taxes`/`cash` at Night (`tax.ts:799-815`) | cash out |
| Property tax | accrual `taxes`/`taxes_payable`; installments `taxes_payable`/`cash` (`property-tax.ts:37-148`) | cash out |
| Depreciation | non-cash `losses`/`equipment` (`tax.ts:535-543`) | book value down |
| Capital-gain reclass | `other_income` debit / `capital_gains` credit (`tax.ts:1121-1137,1245-1262`) | classification |
| NAV | cash, prepaid taxes, taxes payable, equipment book value and land feed `computeNav` | - |

## Source arithmetic

- Rate is a provisional `2000` bps (20%) in every filing/readout path.
- With the current deduction math, taxable income = `income - prepaidInputCap(=50% income) - depreciation - expensing`, then clamped at zero. For a farm with any recorded machinery basis, expensing alone can equal the whole basis, so a first-year return on a modest purchase can easily reach zero taxable income. This is source-derived, not a measured run.
- The prepaid cap deduction alone halves taxable income with no purchase at all.

## Repeatability

- The filing repeats once per crop year (`tax_filed:` marker), and each year re-applies the same cumulative basis deductions (TAX-05).
- The election repeats once per year (`tax_election:`).
- The period close repeats once per year (`period_closed:`).
- Guard paths: `OUTSIDE_FILING_WINDOW`, `ALREADY_FILED`, `INSUFFICIENT_FUNDS`, `ALREADY_ELECTED`, `INVALID_ASSET_CLASS`, `NO_BASIS`, `UNSUPPORTED_ELECTION`, `ALREADY_CLOSED` all fail without partial writes.
- A second filing cycle works, but it inherits the same deduction defects, so the "tax-aware" edge is not a stable strategy until they are fixed.

## Ruleset split: `standard` vs `realism_v1`

The tax, filing, property-tax, capital-gain and close paths read no ruleset flag in the files reviewed. The `realism_v1`-weighted differences this persona touches indirectly are machinery upkeep/debt and the odometer writer, not the tax code.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** No fixed-seed 365-day run was executed; the deduction defects make tax savings large but unmeasured and not the result of the intended election skill.
