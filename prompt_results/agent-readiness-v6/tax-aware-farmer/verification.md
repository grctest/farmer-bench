# Verification - tax-aware farmer

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime behavior was **not re-probed**: no `bun test`, no check chain, no model provider, no
dispatcher probe (none authorized).

## What was verified (source-verified)

- Tax read tools all route through `stateDerivedTaxPosition` / `buildFinancialReport`
  (`observe.ts:1782`, `finance-filings.ts:126`, `observe-alerts.ts:861`, `observe-views.ts:3985`).
- `set_tax_election` calls `applyTaxElection`; marker `tax_election:<year>:<class>`; once per year
  (`finance-tax.ts:144-190`, `tax.ts:243-315`).
- `pay_estimated_tax` posts to `prepaid_taxes` and tracks `taxPrepaidCents`
  (`finance-tax.ts:109-136`); `stateDerivedTaxPosition` reads `prepaid_expenses` (`tax.ts:326`).
- `file_tax_return` window, once-per-year guard, prepayment/refund/payable settlement and marker
  format (`finance-tax.ts:196-395`).
- `postUnderpaymentPenalty` and `postYearEndTaxExtension` run at Night
  (`lending-night.ts:140-141`); `taxAuditNight` runs in `finance-system.ts:178-183`.
- `propertyTaxNight` -> `applyPropertyTax` accrues day 1 and pays installments day 31/214
  (`obligations-night.ts:517`, `property-tax.ts:23-155`).
- `close_period`, `get_balance_sheet`, `get_cash_flow_statement` registered with engine callers
  (`finance-tax.ts:401-499`).
- Basis recording is idempotent and ledger-derived (`tax.ts:51-79`, `458-492`).

## What was not verified

- A profitable tax-timed season or second filing cycle (needs a probe).
- Actual underpayment/audit outcomes under seed 42.
- Runtime dispatcher acceptance of every alias (source schema read only).

## rg / grep queries used

- `applyTaxElection|deferredIncomePosition|deferIncome|depreciationScheduleCents|expensingDeductionCents|cashBasisTaxableIncome|stateDerivedTaxPosition|postUnderpaymentPenalty|applyPendingAssetSaleGains|applyPendingLandSaleGains|postYearEndTaxExtension|postTaxDepreciationNight`
  - located every definition and caller.
- `TAX_FILING_THRESHOLD_CENTS|profitAndLossCents|balanceSheetCents|cashFlowCents|trialBalanceCents|closePeriod|taxAuditNight|propertyTaxNight|buildFinancialReport|buildBalanceSheetReport|buildCashFlowReport`
  - located Night order and statement callers.
- `prepaid_expenses|prepaid_taxes` - proved the readout/filing account mismatch.
- `name: 'get_tax_forms'|...` - confirmed registration of every cited tool.

## Evidence summary

| Class | Used |
|-------|------|
| source-verified | yes (all findings) |
| committed-artifact | only for economic framing |
| runtime-probed | no |
| historical | prior TAX-01/TAX-03/TAX-04 notes treated as leads, re-checked |

## Not re-probed note

Source arithmetic can prove a defect (the wrong prepaid account, the unconditional property-tax post)
but cannot prove a dispatcher path succeeds.
