# 06 — Pricing and reputation

Verdict: **Partially functional**. The guarantee math is exact and enforced, the operating line's rate is state-derived from rating, spread, step-ups and reputation, and callers cannot set or fake the pricing. However, of the four standing bands, only `RESTRICTED` changes terms (STRONG, STABLE and WATCH all carry identical `{limitPct:1, spreadPts:0}`), so the band is largely a label for pricing purposes.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Guarantee fee rate | `GUARANTEE_FEE_BPS = 150` | `feeCents = round(guaranteedCents * 150 / 10000)` | source-verified |
| Guarantee rate discount | `GUARANTEE_RATE_DISCOUNT_BPS = 200` | `effectiveRateBps = max(0, round(baseRateBps - 200 * guaranteePct))` | source-verified |
| Guarantee coverage | `CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct = 90` → `guaranteePct = 0.9` | government_guaranteed request: 90% coverage, 150 bps fee on 90%, 180 bps rate discount | source-verified |
| Fee posted once, before disbursement | `guarantee_fee_paid:<scheduledId>` marker; `postLedgerEntry` `professional_fees`/`cash` | required; insufficient cash returns `INSUFFICIENT_FUNDS` before scheduling | source-verified |
| Caller cannot claim the discount free | `guaranteePct`/`premiumCents`/`premiumRate` in `ignoredArgs`; `guarantee` computed from product only | yes | source-verified |
| Base rate by rating | `RATING_SPREAD_PCT` A 2.5, B 4.0, C 6.0; `DEFAULT_PRIME_PCT = 8.0`; `creditRateBps` | yes | source-verified |
| Operating line rate | `lending-night.ts#operatingLineRateBps` = prime + (rating spread + stepUp + package spread) × `lenderStandingTermFactor`, clamped to calibrated commercial band | yes | source-verified |
| Step-up applied once per priced breach event | `covenantRemedy` / `lender_spread_step_up_pts`; waiver markers prevent re-charging | yes for state-derived breaches; see the `no_new_debt` bug in stage 4 | source-verified |
| Standing bands computed | `lenderStandingBand`: breach → RESTRICTED; D → RESTRICTED; incomplete → WATCH; A/B → STRONG; C → STABLE | computed on live state | source-verified |
| Band terms | `LENDER_BAND_TERMS`: STRONG/STABLE/WATCH = 1/0; RESTRICTED = 0.8/1 | **three bands identical**; only RESTRICTED changes price/limit | source-verified |
| Reputation term factor | `credit.ts#lenderStandingTermFactor` = `2 - reputationTermsMultiplier(score)`; neutral 50 → 1.0 | affects operating line rate | source-verified |
| Lender reputation events | default → `recordDefaultReputation` (−25/−30); full operating-line repayment → +3 once per year; payoff credit key `lender_repaid_full:<year>` | live | source-verified |
| Denial reputation effect | `record_credit_denial` / adverse `request_credit` → advisory claim only; no `adjustReputation` call | none | source-verified |

## Trace

- **Public tools.** `request_credit`, `get_lender_status`, `get_credit_status`, `borrow_operating_line`, `repay_operating_line`, `record_returned_payment`.
- **Handler → engine.**
  - `request_credit` computes `baseRateBps = creditRateBps(product, rating, 8.0)`, then `guaranteePricingCents` for `government_guaranteed`, posts the fee once, and stores `rateBps = effectiveRateBps` in `credit_<scheduledId>_rateBps`. `settleDueCreditDisbursements` → `issueTermLoan` applies `lenderStandingTermFactor` to the stored rate and posts the loan.
  - `operatingLineRateBps` is read by `accrueInterest` nightly and by `get_lender_status`/`get_credit_status` (`lineRateBps`), so readout and charged rate share one authority.
- **Observation/alert.** `get_lender_status` returns `primePct`, `rateBps`, `recorded.rateBps`, `standingBand`, `rating`, optional `guarantee` (with `guaranteedCents`, `feeCents`, `effectiveRateBps`).
- **Ledger/NAV.** Fee and down payment post once; interest accrues through `accrueInterest`; no double posting.
- **Invariants.** Rates are non-negative integers; `guaranteePricingCents` throws on invalid inputs; the handler maps the throw to `VALIDATION_ERROR`.

## Notes

- The prompt claims "the four standing bands move on real events". They do move in the readout, but the *terms table* does not differentiate STRONG from STABLE from WATCH except via the separate incomplete-package haircut. So a "STRONG" farm and a "WATCH" farm with a complete package would price identically; a `WATCH` farm is by definition incomplete, so it also gets 80%/+1. Net: only RESTRICTED adds an independent term change.
- `lenderReadoutExtras` falls back to rating `B` for unknown ratings; fine.
- The guarantee rate discount is scaled by coverage (180 bps at 90%), not a flat 200 bps. That matches the code comment ("in proportion to coverage"); the prompt's "200 bps" is the maximum.
