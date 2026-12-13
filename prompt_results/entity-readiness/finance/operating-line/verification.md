# Verification - operating line of credit

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-ol-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line, 0 debt) |
| Horizon | 365 days |

## Method

Read the relevant non-test `lat.md/` documents plus root `README.md` and
`CHANGELOG.md`; re-derived status from current source along registry ->
availability -> handler -> engine -> Night -> observation -> ledger/NAV ->
invariants. Claims are labelled source-verified / committed-artifact /
runtime-probed / historical; none is runtime-probed.

## Files and symbols read

- `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT`, `#EMERGENCY_MICRO_LOAN_CAP_CENTS`, `#EMERGENCY_MICRO_PERIOD_PCT`, `#EMERGENCY_MICRO_PERIOD_DAYS`, `#creditDecision`, `#creditRateBps`, `#creditRateSpreadPct`, `#lenderStandingTermFactor`, `#creditProductAvailable`, `#hasPendingCreditDisbursement`, `#recordLoanDefaultConsequences`, `#applyOverdraftDistress`, `#pledgedCollateralValueCents`, `#pledgedCollateralHeadroomCents`, `#creditPledgeView`
- `src/farmbench/engine/finance.ts#borrowOperatingLine`, `#repayOperatingLine`, `#accrueInterest`, `#issueTermLoan`, `#accrueTermLoanInterest`, `#accrueEmergencyMicroInterest`, `#serviceDueTermLoans`, `#requestEmergencyMicro`, `#settleDueCreditDisbursements`
- `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `#settlementSweepsNight`, `#covenantsNight`
- `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY`, `#COVENANT_CHECK_DAY`, `#COVENANT_THRESHOLDS`, `#checkLenderCovenants`, `#covenantRemedy`, `#rolloverOperatingLine`, `#lienSaleGuard`, `#lienSaleStatusForLot`, `#borrowingBaseCents`
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#LENDER_REPUTATION_KEY`, `#DEFAULT_REPUTATION_SCORE`, `#reputationTermsMultiplier`, `#reputationPriceMultiplier`, `#reputationServiceFeeMultiplier`, `#recordDefaultReputation`, `#REPUTATION_TRUSTED_MIN_SCORE`
- `src/farmbench/tools/registry/finance.ts#borrow_operating_line`, `#repay_operating_line`, `#request_emergency_micro`, `#get_credit_status`, `#refinance_loan`
- `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `#pledge_collateral`, `#release_lien`, `#pay_off_lien`
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; economics not established; 365-day repeatability unverified.
