# Findings and fixes - tax-aware farmer

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 3, Medium 1, Low 2.**

TAX-01 is resolved in part (see README) and is not re-listed. TAX-03 and TAX-04 are confirmed resolved.

---

## TAX-05 (High) - The same cumulative purchase basis is deducted every year, and each purchase is recorded twice

- Evidence class: source-verified.
- Where: `src/farmbench/engine/tax.ts#recordPurchaseBasesFromLedger` (`479-513`, double key at `506-510`), `#recordedPurchaseBasisCents` (`75-84`), `#taxElectionState` (`141-171`), `#stateDerivedTaxPosition` (`337-357`), consumed by `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` (`230-239`).
- Why: `eligibleSpendCents` sums every `tax_basis:` key ever recorded, with no year scoping and no removal on disposal (the sale path re-stamps the basis, `1271-1281`). `taxElectionState` then applies the §179 deduction, bonus depreciation and straight-line depreciation to that total, and `stateDerivedTaxPosition` deducts all three on every filed return. A machine purchase also records the same cost under both its equipment id and its machine id, doubling the basis. So one purchase yields repeated, doubled deductions for the rest of the run.
- Fix: scope basis to the acquisition year for the annual election (or compute a per-year depreciation allowance from a persisted schedule with a remaining-basis field), record one basis key per asset (prefer the machine id), and clear/reduce the basis on disposal. The tax return should deduct only the current year's allowance.
- Positive regression: a 100,000c machine bought in year 0 produces exactly one §179/depreciation deduction in year 0 and zero new expensing in year 1.
- Negative regression: two distinct machines still add their two bases once each.

## TAX-06 (High) - Closing the period before filing erases the income the return measures

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/finance-tax.ts#close_period` (`377-434`) -> `src/farmbench/engine/ledger.ts#closePeriod` (`554-601`) versus `src/farmbench/engine/tax.ts#ordinaryTaxIncomeCents` (`96-114`) and `#measuredTaxIncomeCents` (`122-124`); `#postYearEndTaxExtension` (`649-686`).
- Why: `closePeriod` zeroes every income and expense account into `retained_earnings`. The return measures income from exactly those accounts (`crop_sales`, `livestock_sales`, `other_income`, `gov_payments`, `custom_work`, and `taxableIncomeIncludingPatronageCents` reads the same set). An agent can `close_period` any day from morning, then file after day 300 with income read as zero (only untaxed capital gains survive). The day-365 extension memo also stops firing because its threshold check uses the same accounts.
- Fix: make the tax measurement close-aware - either snapshot the year's income totals at close (e.g. into `finance.taxYearIncomeCents` or a `tax_income_snapshot:<year>` marker) and have `ordinaryTaxIncomeCents` read the snapshot when the year is closed, or refuse `file_tax_return` after the year's period close and require filing first. Keep one measurement authority for the return, the extension memo and the reports.
- Positive regression: after a close, the return still reports the pre-close income and tax due is unchanged.
- Negative regression: a year with no close still measures income from the live accounts.

## TAX-07 (High) - The prepaid-input *cap* is deducted as if it were an expense

- Evidence class: source-verified.
- Where: `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (`349-356`, `deductionsCents: election.prepaidInputCapCents`) and `src/farmbench/engine/calibrated-finance.ts#prepaidInputCapCents` (`476-483`, 50% of income).
- Why: `prepaidInputCapCents` is a ceiling on how much prepaid input expense is deductible, but the return subtracts the ceiling itself as a deduction. No prepaid purchase is required, so every return gets a free deduction of half its ordinary income (reduced again by depreciation/expensing). A tax planner can lower tax due by half with no action at all.
- Fix: compute the actual prepaid input expense from persisted prepaid-expense postings (e.g. `prepaid_expenses` debits attributable to input purchases) and deduct `min(actualPrepaidInputCents, prepaidInputCapCents(income))`; publish both the cap and the applied amount.
- Positive regression: with no prepaid input purchases the applied deduction is 0 and tax due is unchanged by the cap.
- Negative regression: with 80,000c of prepaid inputs and income 100,000c the deduction is 50,000c (the cap).

## TAX-08 (Medium) - The prepaid-tax readout reads the wrong ledger account

- Evidence class: source-verified.
- Where: `src/farmbench/engine/tax.ts:345-355` (`prepaidCents: Math.min(prepaid_expenses, income)`) versus `src/farmbench/tools/registry/finance-tax.ts:71-83` (`prepaid_taxes`) and `:240-243` (`finance.taxPrepaidCents`).
- Why: estimated payments post to `prepaid_taxes` and are tracked in `finance.taxPrepaidCents`, but the form readout takes `prepaid_expenses` (which holds prepaid input purchases). `get_tax_forms`/`get_tax_status` can therefore show a large "prepaid tax" the farmer never paid, and hide real tax prepayments once inputs are prepaid.
- Fix: in `stateDerivedTaxPosition` read `state.finance.taxPrepaidCents` (or `accountBalanceCents(ledger,'prepaid_taxes')`) for the prepaid display, keeping the input prepayment separate.
- Positive regression: after `pay_estimated_tax 10,000`, the form shows 10,000 prepaid regardless of prepaid input balances.
- Negative regression: prepaying inputs does not change the tax-prepaid figure.

## TAX-09 (Low) - Filing readouts hardcode the 20% rate

- Evidence class: source-verified.
- Where: `src/farmbench/engine/tax.ts:784-791` (`estimatedTaxDue(..., 2000)`), `src/farmbench/tools/registry/finance-filings.ts:155-165` (same literal).
- Why: the provisional rate is duplicated as a literal in readout/settlement paths instead of a published constant, so a calibration change would leave the penalty and quarterly suggestion on the old rate.
- Fix: export one `PROVISIONAL_INCOME_TAX_RATE_BPS` from the tax or calibrated finance module and use it everywhere.
- Positive regression: changing the constant moves the penalty and the quarterly estimate together.
- Negative regression: at the current value the numbers are unchanged.

## TAX-10 (Low) - The post-filing quarterly suggestion ignores deductions

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/finance-filings.ts:155-165`.
- Why: once filed, `annualDueCents` recomputes `estimatedTaxDue` from `filed.incomeCents` with `deductionsCents: 0`, so the suggested quarterly payment is far above the tax that was actually due and paid.
- Fix: store the tax due (or the full deduction total) in `taxLastFiled` and use it for the suggestion.
- Positive regression: after filing, `suggestedQuarterlyCents` equals a quarter of the filed tax due.
- Negative regression: before filing the suggestion still comes from the live position.
