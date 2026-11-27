# Finance and capital

Money movement is double-entry, settled nightly, and constrained by credit, obligations, and tax.

Finance is where most long-horizon failure lives: cash, debt, leases, payroll, insurance, and tax all settle in a fixed Night order. Scoring reads these balances directly. See [[simulation#Tick ordering]] and [[scoring#NAV and outcomes]].

## Ledger

Every money movement is a balanced posting against a fixed chart of accounts.

[[src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS]] defines the account set, and [[src/farmbench/engine/ledger.ts#postLedgerEntry]] rejects unbalanced postings. [[src/farmbench/engine/ledger.ts#accountBalanceCents]] reads a balance, [[src/farmbench/engine/ledger.ts#assertLedgerBalanced]] guards every state check, and [[src/farmbench/engine/ledger.ts#profitAndLossCents]], [[src/farmbench/engine/ledger.ts#balanceSheetCents]], and [[src/farmbench/engine/ledger.ts#cashFlowCents]] derive statements from the same postings. [[src/farmbench/engine/ledger.ts#createLedgerState]] opens a ledger and [[src/farmbench/engine/ledger.ts#closePeriod]] plus [[src/farmbench/engine/ledger.ts#trialBalanceCents]] verify a closed period.

## Night settlement

Night finance runs fixed ordered subsystems whose order is hash order.

[[src/farmbench/engine/finance-system.ts#createFinanceSystem]] composes lifecycle, household, insurance, payroll, tax-audit, obligations, transfers, compliance, and lending passes. Subsystem order is part of run identity, so reordering requires a golden review. [[src/farmbench/engine/finance/night-context.ts]] carries Night scratch (clock, seed, knobs, failure candidates) that never enters farm state.

## Credit and debt

Operating lines, term loans, and emergency micro-credit turn distress into explicit decisions.

[[src/farmbench/engine/finance.ts#borrowOperatingLine]], [[src/farmbench/engine/finance.ts#issueTermLoan]], and [[src/farmbench/engine/finance.ts#accrueInterest]] move debt through the ledger, while [[src/farmbench/engine/finance.ts#serviceDueTermLoans]] settles scheduled payments. [[src/farmbench/engine/credit.ts#creditDecision]] and [[src/farmbench/engine/credit.ts#ratingFromSignals]] gate applications, and [[src/farmbench/engine/credit.ts#creditProductAvailable]] encodes eligibility rules. Interest accrues separately for [[src/farmbench/engine/finance.ts#accrueTermLoanInterest]] and [[src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest]], [[src/farmbench/engine/finance.ts#repayOperatingLine]] reduces the line, and [[src/farmbench/engine/finance.ts#syncDebt]] reconciles balances. Rates derive from [[src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT]] through [[src/farmbench/engine/credit.ts#creditRateBps]] and [[src/farmbench/engine/credit.ts#creditRatingFromApplications]], with [[src/farmbench/engine/credit.ts#applyRatingEvent]] recording changes. Distress draws are capped by [[src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS]] and charged via [[src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents]] once per 10-day period (tracked on `TermLoanState.microInterestChargedThroughDay`) rather than every Night; [[src/farmbench/engine/credit.ts#applyOverdraftDistress]] charges prolonged overdrafts. `coop_capital_call` credits both the `coop_equity` ledger asset and the co-op's `equityCents` NAV input, so a call does not leak value. Calibrated lender limits and the working-capital/debt-to-asset/DSCR denial triggers with FSA fallback are in [[src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS]] and [[src/farmbench/engine/calibrated-finance.ts#commercialDenialReason]], and simplified tax elections (§179, bonus, MACRS, prepaid cap) in [[src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX]].

## Lender covenants and collateral

Covenants, collateral pledges, and review windows turn lender terms into enforceable constraints on sales and cash.

[[src/farmbench/engine/lender.ts#LENDER_COVENANTS]] and [[src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS]] define the tests, [[src/farmbench/engine/lender.ts#checkLenderCovenants]] evaluates them, and [[src/farmbench/engine/lender.ts#covenantRemedy]] applies the remedy. [[src/farmbench/engine/lender.ts#borrowingBaseCents]] and [[src/farmbench/engine/lender.ts#eligibleCollateralCents]] bound draws, while [[src/farmbench/engine/lender.ts#recordCollateralPledge]], [[src/farmbench/engine/lender.ts#recordLienRelease]], and [[src/farmbench/engine/lender.ts#lienSaleGuard]] govern pledged assets. [[src/farmbench/engine/lender.ts#lenderPackageStatus]] checks required documents and [[src/farmbench/engine/lender.ts#lenderReviewWindowOpen]] bounds the review period; [[src/farmbench/engine/lender.ts#GUARANTEE_FEE_BPS]] prices a guarantee.

## Obligations, tax, and bankruptcy

Unpaid obligations, accruals, and tax filings feed both NAV and the bankruptcy gate.

[[src/farmbench/engine/tax.ts#taxableIncome]], [[src/farmbench/engine/tax.ts#estimatedTaxDue]], and [[src/farmbench/engine/tax.ts#depreciationScheduleCents]] model filings, while [[src/farmbench/engine/property-tax.ts#applyPropertyTax]] accrues land tax. Filing starts at [[src/farmbench/engine/tax.ts#TAX_FILING_THRESHOLD_CENTS]]; [[src/farmbench/engine/tax.ts#cashBasisTaxableIncome]], [[src/farmbench/engine/tax.ts#depreciationExpenseCents]], and [[src/farmbench/engine/tax.ts#expensingDeductionCents]] compute the base, and [[src/farmbench/engine/tax.ts#underpaymentPenalty]] charges shortfalls. [[src/farmbench/engine/scoring.ts#bankruptcyReason]] is the authoritative terminal failure check that snapshots, dispatcher, and scoring all share. `get_upcoming_obligations` aggregates scheduled payables, term loans, premiums, lease rent, wages payable, and property-tax installments into a horizon-sorted payable wall through [[src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems]]; the same items feed `Observation.cashFlow` every round so the payable wall is visible without an explicit tool call. `project_cash_flow` combines them with [[src/farmbench/engine/financial-report.ts#buildCashFlowReport]] to report the projected balance and shortfall, and a high-severity `finance` alert fires when payables exceed cash on hand.

## Lifecycles and reports

Expiry and settlement advance automatically, and reports derive from the same postings.

[[src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles]] advances market, land, and financial expiries. [[src/farmbench/engine/financial-report.ts#buildFinancialReport]] computes period totals, while [[src/farmbench/engine/financial-report.ts#buildBalanceSheetReport]] and [[src/farmbench/engine/financial-report.ts#buildCashFlowReport]] produce statement views.

## Final finance parity pass

Provider schemas, aliases and observation now share one authority for finance terms.

[[src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs]] adds the handler keys the generated vocabulary omitted without editing the generated table; [[src/farmbench/tools/registry/finance-credit.ts#creditAliasInvoke]] backs the `record_collateral_pledge`/`record_lien_release` aliases. `get_upcoming_obligations` names loan, covenant, option, futures and contract deadlines with enabling tools, and `get_credit_status` names `request_credit` as the single loan opener.

Standing now reaches market terms: [[src/farmbench/engine/options.ts#standingPriceFactor]] widens option premium for low-reputation counterparties, and [[src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents]] raises the futures maintenance floor from the same persisted score. The prompt-compatible constant aliases in [[src/farmbench/engine/markets.ts#_MAINTENANCE_MARGIN_RATE]] forward to the published values, and [[src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents]] uses the cited settlement factor.
