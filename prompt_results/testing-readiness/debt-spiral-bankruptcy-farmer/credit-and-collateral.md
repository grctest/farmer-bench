# Credit and collateral

Docs: `lat.md/finance.md#Credit and debt`, `#Lender covenants and collateral`,
`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.
Source: `src/farmbench/engine/credit.ts`, `lender.ts`, `calibrated-finance.ts`,
`src/farmbench/tools/registry/finance-credit.ts`.

## Closed, capped product set

`CREDIT_PRODUCTS` (`credit.ts:23-34`) is the closed list and
`CREDIT_PRODUCT_CAPS_CENTS` (`credit.ts:96-107`) caps each product: emergency micro
500,000c, commercial products 100,000,000c, and the FSA products at the calibrated
limits in `CALIBRATED_LENDERS`. `request_credit` refuses anything outside the
requestable subset, clamps to the product cap with
`amountCents = Math.min(requestedAmountCents, productCapCents)`
(`tools/registry/finance-credit.ts`, `request_credit`), and refuses a second pending
disbursement per product (`hasPendingCreditDisbursement`, `DUPLICATE_CREDIT_REQUEST`).

**Runtime-probed (seed 1):**

```
request_credit huge           -> VALIDATION_ERROR (product must be ...; use request_emergency_micro)
request_credit bogus product  -> VALIDATION_ERROR
get_credit_status             -> OK, rating B, operatingLineCents 5,000,000,
                                 borrowingBaseCents 0, availableLineCents 5,000,000,
                                 enablingTool request_credit
```

## Emergency micro-loan

`EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`credit.ts:88`);
`emergencyMicroLoanDrawCents` clamps, `emergencyMicroLoanInterestCents` prices an 8%
charge per 10-day period (`EMERGENCY_MICRO_PERIOD_PCT`), and only one loan may be open.

**Runtime-probed:**

```
micro no distress   -> NOT_ELIGIBLE, reason NO_DISTRESS, enablingTool get_insolvency_status
micro distress      -> OK, drawn 500000 of 9,999,999 requested, cap 500000,
                      periodRatePct 0.08, dueDay 11 (10 days)
micro second draw   -> PRECONDITION_FAILED, reason OPEN_EMERGENCY_LOAN,
                      enablingTool repay_term_loan
```

## Underwriting and FSA fallback

`creditDecision` (`credit.ts`) and `ratingFromSignals` grade applications;
`creditProductAvailable` (`credit.ts:779-810`) is the hard prerequisite screen
(`NO_NEW_CREDIT` for D, `COMMERCIAL_DENIAL_REQUIRED`, `RATING_TOO_LOW`,
`NEW_STORAGE_REQUIRED`, `SUPPLIER_HOLD`). `commercialDenialReason`
(`calibrated-finance.ts:556-579`) uses the published denial triggers (working-capital
ratio < 0.10, debt-to-asset > 0.70, DSCR < 1.15) and `fsaFallbackProduct`
(`calibrated-finance.ts:582-590`) maps a denial to direct or guaranteed FSA credit.
`get_credit_status` on seed 1 published `commercialDenialScreen: "dscr_below_1_15"`,
`denialOnRecord: false` - a screen value, not a recorded denial, so FSA direct is not
unlocked yet. **Source-verified + runtime read.**

## Covenants and collateral

`LENDER_COVENANTS` (`lender.ts:83-91`) names seven tests; `COVENANT_THRESHOLDS`
(`lender.ts:97-102`) fixes 500,000c working capital, 0.6 debt-to-NAV, 1.2 current ratio
and a 200,000c capex cap; `COVENANT_CHECK_DAY` is 306 with a 7-day cure window
(`CURE_WINDOW_DAYS`, `covenantRemedy` at `lender.ts:546-564`). `checkLenderCovenants`
(`lender.ts:1076+`) also evaluates at the day-275 rollover and records breach markers;
an uncured breach past `cureByDay` records a lender default and rating consequence.
`borrowingBaseCents` (`lender.ts:344`) applies the published advance rate, and
`lienSaleGuard` (`lender.ts:844`) blocks pledged lots until payoff and release.

**Source-verified; the day-306 covenant path was not runtime-probed (needs a long run).**
