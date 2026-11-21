# Stage 1 — Orientation: can the agent see its tax position?

Intended behavior: `lat.md/finance.md#Obligations, tax, and bankruptcy` says taxable income, filings, depreciation and penalties feed both NAV and the bankruptcy gate, and that `get_upcoming_obligations` plus `Observation.cashFlow` make the payable wall visible. `lat.md/tools.md#Observations` says `buildObservation` projects fields, deadlines, notices and postings into one view. A tax planner should therefore see measured income, accrued property tax, depreciation schedules, election deadlines, and filing dues before acting.

## What works now

- The underlying state exists: `finance.taxPrepaidCents`, `finance.taxLastFiled`, `finance.propertyTaxAccruedCents`, `finance.propertyTaxAccrualYearIndex`, `finance.propertyTaxInstallmentsPaid` are real fields on `FarmState.finance` (`src/farmbench/engine/state/finance-state.ts`).
- `get_upcoming_obligations` surfaces property-tax installments as payable-wall items through `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts:201-230`), and `Observation.cashFlow` uses the same items (`src/farmbench/engine/observe.ts:1722`).
- `get_financial_report` returns a real P&L derived from ledger postings over a window/category (`src/farmbench/tools/registry/observe.ts:513`, `src/farmbench/engine/financial-report.ts:76`). On seed 1 day 1 the default 365-day window returns revenue 0, expense 96c (bedding), net -96c.
- `get_observation`, `get_finance`, `get_nav_breakdown` are callable in all phases and give cash, debt, operating line and NAV (day-1 probe: cash 10,000,000c, operating line 5,000,000c, navCents 26,586,000).

## What is broken or missing now

- **`get_tax_status` is not a state read.** Its handler reads `incomeCents` and `deductionsCents` from tool arguments and returns `taxableIncome`/`estimatedTaxDue` of those arguments (`src/farmbench/tools/registry/observe.ts:1395-1421`). A default call on the opening farm returns `{taxableIncomeCents: 0, estimatedTaxDueCents: 0}` even though the farm has income accounts, prepaid taxes and a filing history. This is the tool an agent would naturally call to "see its tax position".
- **`get_tax_forms` is a calculator, not a readout.** Income, deductions, asset cost, useful life, expensing eligibility and limit are all caller arguments defaulting to 0 (`src/farmbench/tools/registry/finance-filings.ts:88-98`). Only `prepaidCents` and `filedThisYear`/`extensionThisYear` come from state (`:145-158`). Calling it with `incomeCents:10M, deductionsCents:2M` plus depreciation/expensing args yields `taxableIncomeCents:2M`, while `get_tax_status` with the same income/deductions but no election args yields `taxableIncomeCents:8M` — two "tax status" tools disagree because they compute from caller input.
- **`Observation` has no tax slice.** The interface (`src/farmbench/engine/observe.ts:440-588`) has `finance`, `cashFlow`, `deadlines`, `notices`, `activity`, but no `taxPosition`, no `depreciation`, no `filed`/`due`, no `propertyTax`. The seed-1 observation key list confirms this.
- **`namedDeadlines` omits every tax date.** The function includes contract, insurance, certification, lease and compliance-filing deadlines (`src/farmbench/engine/observe.ts:1608-1770`) but no filing threshold date, no quarterly estimated-tax due days (`[90,180,270,360]` live in `get_tax_forms`, `finance-filings.ts:159`), and no §179/bonus election window. The seed-1 deadline kinds were only `lease_rent` and `insurance_claim_cutoff`.
- **Quarterly tax notices carry no amount and no enabling tool.** `statusNoticesNight` emits `ESTIMATED_TAX_PAYMENT_DUE` with the fixed message "Estimated tax payment due" on days 90/180/270/360 (`src/farmbench/engine/finance/compliance-night.ts:136-150`); there is no `amountCents` and no `enablingTool: 'pay_estimated_tax'`, so the agent cannot size or act on the notice directly.
- **No tax lever in the opportunity surface.** `get_profit_levers` and `visibleProfitOpportunities` contain no tax/election entry (`src/farmbench/engine/profit-opportunities.ts`, no tax matches).

## Exact fixes

1. Replace the body of `get_tax_status` (`src/farmbench/tools/registry/observe.ts:1395`) with a state-derived readout: call `buildFinancialReport(state, { fromAbsoluteDay: yearStart, toAbsoluteDay: today })` for measured income, add `state.finance.taxPrepaidCents`, `taxLastFiled`, `propertyTaxAccruedCents`, and derive `estimatedTaxDue` at the published 2000 bps. Make remaining caller args optional overrides only.
2. In `get_tax_forms` (`finance-filings.ts:80`), default `incomeCents`/`deductionsCents` from the ledger-derived report rather than `0`; add `filed`, `due`, `quarterly` and `propertyTax` lines sourced from state. Keep the schedule/expensing preview as a `dry_run`-style calculation, clearly labelled `projection: true`.
3. Add a `tax` slice to `Observation` (`observe.ts:440`): measured income, taxable income basis, prepaid cents, filing state, property-tax accrual/installments, and the four estimated-tax due days — each with an `enablingTool`.
4. Extend `namedDeadlines` (`observe.ts:1608`) with `tax:estimated:1..4` on days 90/180/270/360 and `tax:filing` at year end, each with `enablingTool: 'pay_estimated_tax'` / `'file_tax_return'`.
5. Give `ESTIMATED_TAX_PAYMENT_DUE` an amount computed from the ledger-derived annual estimate and an `enablingTool` (`compliance-night.ts:136`).
6. Add a tax-election lever to `src/farmbench/engine/profit-opportunities.ts` naming `get_tax_forms`, `pay_estimated_tax` and `file_tax_return`.
