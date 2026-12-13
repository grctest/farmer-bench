# Verification - term loan

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-tl-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (no term loans, 5,000,000c operating line) |
| Horizon | 365 days |

## Method

Read the relevant non-test `lat.md/` documents plus root `README.md` and
`CHANGELOG.md`; re-derived status from current source along registry ->
availability -> handler -> engine -> Night -> observation -> ledger/NAV ->
invariants. Claims are labelled source-verified / committed-artifact /
runtime-probed / historical; none is runtime-probed.

## Files and symbols read

- `src/farmbench/engine/finance.ts#issueTermLoan`, `#accrueTermLoanInterest`, `#serviceDueTermLoans`, `#settleDueCreditDisbursements`, `#requestEmergencyMicro`, `#termLoanDefaultSettled`
- `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`
- `src/farmbench/engine/credit.ts#CREDIT_PRODUCTS`, `#CREDIT_PRODUCT_TERM_DAYS`, `#CREDIT_PRODUCT_CAPS_CENTS`, `#creditDecision`, `#creditRateBps`, `#lenderStandingTermFactor`, `#hasPendingCreditDisbursement`, `#recordLoanDefaultConsequences`, `#pledgedCollateralValueCents`
- `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY`, `#COVENANT_THRESHOLDS`, `#checkLenderCovenants`, `#covenantRemedy`, `#lienSaleGuard`, `#borrowingBaseCents`
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#LENDER_REPUTATION_KEY`, `#reputationTermsMultiplier`, `#recordDefaultReputation`
- `src/farmbench/tools/registry/finance.ts#get_credit_status`, `#refinance_loan`, `#get_lender_status`, `#get_insolvency_status`, `#repay_operating_line`
- `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `#pledge_collateral`, `#release_lien`, `#pay_off_lien`
- `src/farmbench/tools/registry/machinery.ts#buy_machine` (financed path)
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; the amortisation claim is source-only; economics not
established; 365-day repeatability unverified.
