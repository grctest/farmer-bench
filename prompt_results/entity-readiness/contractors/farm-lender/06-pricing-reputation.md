# Stage 6 - Pricing and reputation

**Contract:** `guaranteePricingCents` charges 150 bps and grants a 200 bps rate discount; spread step-ups are applied once; the four standing bands STRONG/STABLE/WATCH/RESTRICTED move on real events; fees are not caller-adjustable and a caller cannot claim a guarantee discount without paying the fee.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Guarantee fee 150 bps of the guaranteed portion | `lender.ts#guaranteePricingCents`: `feeCents = round(guaranteedCents * GUARANTEE_FEE_BPS / 10000)`, `GUARANTEE_FEE_BPS = 150` | source-verified |
| Guarantee discount 200 bps | `effectiveRateBps = max(0, round(baseRateBps - GUARANTEE_RATE_DISCOUNT_BPS * guaranteePct))`, `GUARANTEE_RATE_DISCOUNT_BPS = 200`; at the calibrated 90% guarantee the realized discount is 180 bps, i.e. the discount is proportional to coverage | source-verified |
| Guarantee percentage is not caller-set | `request_credit` derives `guaranteePct` from `CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct/100`; a caller `guaranteePct` is echoed in `ignoredArgs` | source-verified |
| Fee must be paid before the discount is granted | `request_credit` posts the fee to `professional_fees`/`cash` before scheduling the disbursement; if cash is short it returns `INSUFFICIENT_FUNDS` with no state change | source-verified |
| Discount reaches settlement | the discounted `rateBps` is stored as `credit_<scheduledId>_rateBps` and read by `settleDueCreditDisbursements` into the term loan's `annualInterestBps` | source-verified |
| Step-up applied once per waiver event | `lender_spread_step_up_pts += remedy.rateStepUpPts`; a per-covenant waiver marker prevents re-charging the same breach in the same year | source-verified |
| Step-up can stack across events | a new breached covenant (or a new year) charges again and adds another point; the counter resets only on a breach-free check at day >= 306 | source-verified |
| Four bands move on real events | `lenderStandingBand`: breaches > 0 -> RESTRICTED; incomplete package -> WATCH; rating A/B -> STRONG; else STABLE | source-verified |
| Bands move terms | `LENDER_BAND_TERMS`: STRONG, STABLE and WATCH are all `{limitPct: 1, spreadPts: 0}`; only RESTRICTED is `{0.8, 1}` | source-verified |
| D rating handled | `file_lender_package` passes `creditRatingFromApplications` (can be D) to `lenderStandingBand`, which returns STABLE for D when the package is complete and there are no breaches; `get_lender_status` maps D to C before the band | source-verified |
| Fees not caller-adjustable | caller `premiumCents`, `premiumRate`, rate/tenor args are ignored (see LEND-22); the fee is a constant | source-verified |
| Reputation moves price | `credit.ts#lenderStandingTermFactor` = `2 - reputationTermsMultiplier(score)` multiplies the line spread and the term-loan rate (`finance.ts:458`, `lending-night.ts:77`); only a default writes lender reputation (`recordLoanDefaultConsequences`) | source-verified |
| Rating can improve | `applyRatingEvent` has positive branches (`profitable_season`, `land_equity_gain`) but no caller; `ratingFromSignals` has no live caller | source-verified |

## Trace

- **Public tool/action and exact schema:** `request_credit` (guarantee pricing), `get_lender_status` (what-if guarantee), `record_returned_payment`, `record_collateral_pledge`/`release_lien`.
- **Registration and availability predicate:** unconditional, `M/A/E` / `*`.
- **Handler:** `finance-credit.ts#request_credit`, `finance.ts#get_lender_status`.
- **Engine mutation:** `guaranteePricingCents`, `lenderStandingBand`, `lenderReadoutExtras`, `lenderStandingTermFactor`, `applyRatingEvent`.
- **Scheduler/Night caller:** `interestAccrualNight` prices the step-up and standing factor nightly.
- **Persisted state and invariants:** `guarantee_fee_paid:<scheduledId>`, `lender_spread_step_up_pts`, `credit_rating:*`, lender reputation record; `assertProgramsState` bounds funds.
- **Observation/alert:** `get_lender_status` guarantee block, standing band and rating; `RETURNED_PAYMENT` notice.
- **Ledger/NAV settlement:** guarantee fee and waiver fee post to `professional_fees`/`cash`; the discounted rate settles on the term loan.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#guaranteePricingCents`, `#LENDER_BAND_TERMS`, `#lenderStandingBand`.
- **Evidence class:** source-verified.

## Assessment

The guarantee math is exact and non-exploitable: the caller cannot set the coverage or the fee, the fee is posted before the term exists, and the discounted rate is what disbursement consumes. The 200 bps figure is a full-coverage maximum; realized discount is `200 × coverage` (180 bps at 90%), which matches the function's own "in proportion to coverage" documentation but not a literal reading of "grants a 200 bps discount".

The band system is the weak half. Three of four bands are term-identical, so only RESTRICTED - which requires an open breach - changes price or limit; package completeness (WATCH) and good ratings (STRONG) do not move terms through the band itself (the incomplete-package penalty is applied separately by `operatingLineLimit`). A D rating is never RESTRICTED at filing. The rating only degrades: no live path applies a positive rating event, so a farm cannot earn its way back from C/D.

## Findings

- LEND-11 (bands term-identical; D never RESTRICTED), LEND-18 (no rating improvement path), LEND-12 (returned-payment fee repeatable).
