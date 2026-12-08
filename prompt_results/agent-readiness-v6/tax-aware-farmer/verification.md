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

## Enhancement pass

Re-verified against current source only (no runtime, no bash; reads/greps through the file tools).

- TX-51-A - still true: `tax.ts:324-327` reads `prepaid_expenses`; `finance-tax.ts:115,129` post to `prepaid_taxes`/`taxPrepaidCents`; `finance-tax.ts:270` files from `taxPrepaidCents`. Confirmed Medium.
- TX-51-B - still true: `property-tax.ts:119-126` computes the shortfall, `:127-148` posts the full installment; `obligations-night.ts:547-558` records the candidate afterwards. Confirmed Medium.
- TX-51-C - still true and re-graded Medium -> High: `tax.ts:87-105` excludes `capital_gains`; `tax.ts:920-936,1002-1018` move the gain out of `other_income` into it; `capitalGainsAccountCents` (`tax.ts:865-868`) has no consumer outside `tax.ts`. The reclassification actively removes taxable ordinary income, so the defect is an exploitable tax shield.
- TX-51-D - still true: `finance-tax.ts:144-190` mutates the election; `tax.ts:202-205,253-260` echo the expensing/cost args as ignored. Confirmed Low (the prompt's TAX-01 "no mutation" note is stale).
- TX-51-E - still true: `deferIncome` (`tax.ts:818-824`) has no caller; `deferredIncomePosition` (`tax.ts:832-842`) is used only at `finance-tax.ts:283`.
- TX-51-F - mechanism true (`tax.ts:1068-1069` skip) but the stated consequence is inverted: a skipped reclassification leaves the gain in `other_income`, which is taxed; the reclassification is what moves it to the untaxed `capital_gains` bucket. Corrected; fix re-targeted to a `BASIS_MISSING` notice gated on TX-51-C.
- NEW-01 - `tax.ts:333` clamps the readout prepaid to income while `finance-tax.ts:270-273` uses the full prepayment.
- NEW-02 - `tax.ts:642-650` duplicates the income-account list from `tax.ts:87-105` without the clamp.

Grep/read queries used in this pass:
- `prepaid_expenses|prepaid_taxes` and `prepaid_taxes|taxPrepaidCents` (engine vs registry)
- `export function (stateDerivedTaxPosition|measuredTaxIncomeCents|postLandSaleGain|deferIncome|deferredIncomePosition|applyPendingAssetSaleGains|underpaymentPenalty|estimatedTaxDue|applyTaxElection|validateTaxElection|recordPurchaseBasis|postTaxDepreciationNight|applyPendingLandSaleGains|postUnderpaymentPenalty)` in `src/farmbench/engine/tax.ts`
- `capitalGainsAccountCents|CAPITAL_GAINS_ACCOUNT_ID`, `deferIncome|deferredIncomePosition`, `applyPendingAssetSaleGains|applyPendingLandSaleGains|postLandSaleGain` across `src/farmbench`
- `other_income` in `machinery.ts`/`structures.ts` (to prove the sale posting direction)
- `export function accountBalanceCents` (`ledger.ts:357`, normal-direction balances)
- `postUnderpaymentPenalty|postYearEndTaxExtension` (`lending-night.ts:140-141`), `taxAuditNight|propertyTaxNight` (`finance-system.ts:178,183,191`)

Evidence-class summary: all re-checked claims are source-verified; no committed-artifact claim was re-used; runtime-probed remains absent.
