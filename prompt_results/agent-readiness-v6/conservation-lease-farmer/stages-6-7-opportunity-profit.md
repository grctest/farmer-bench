# Stages 6-7 - Opportunity cost, profit and repeatability

Source-only: no seed, no probe; runtime behaviour **not re-probed**. All claims **source-verified**.

## Stage 6 - Opportunity cost

Goal: compare the posted annual payment with the foregone crop contribution on the same acres, and check that caller assumptions cannot replace state-derived payment or restriction truth.

| Check | Source-verified behaviour |
| --- | --- |
| Payment authority | `publishedLandEnterpriseBands(...).paymentAuthority === 'enrollment'`: the payment is `acres x published per-acre rate x remaining days / 365` computed in `enrollLandEnterprise`. No tool argument sets the rate; `acres` is bounded by `field.acres`. |
| Restriction authority | `LAND_ENTERPRISES[kind].restrictsCropping` is a code constant, and the field flag is engine state; caller labels are not read. |
| Foregone crop contribution | **No engine helper joins the two.** `landEnterpriseOpportunityRelevance` (`land-enterprises.ts`, last function) only scores lever relevance (25/30) for observation. The status view publishes bands, enrollments and clawback previews but no crop-margin comparison. An agent must combine `get_field_status`, catalog economics (`cropEconomicIndicators`) and the band itself. |
| Exploitability | None from the caller side: acres and kind are validated; the payment is engine-derived. |

Stage 6 verdict: **partially functional** - the economic inputs are authoritative, but the comparison is agent-side only (CL-5, Low).

## Stage 7 - Profit and repeatability

Goal: complete enrollment, duty compliance and a clean termination or expiry within 365 days; verify cash and NAV recognize the payment once; separate technical support from economic viability.

| Check | Source-verified behaviour |
| --- | --- |
| One payment per enrollment | Ledger once-key `land-payment:<id>` prevents a double post of the same enrollment. |
| Payment once per field-year? | **No** - after termination the enrollment id is gone and a new enrollment pays again in the same year (CL-1). |
| Cash reaches NAV once | `computeNav` prices cash; the `landEnterpriseReceivable` memo bucket is excluded from `total` (`scoring.ts:979,1029` and `NAV_BUCKET_PRODUCERS`), so the payment is not counted twice. |
| Duty compliance reaches cash | Breach debits the income account and credits cash/AP; AP is in NAV obligations. |
| Clean termination | 20% clawback; 80% retained for the year. |
| Expiry | At year rollover the enrollment expires and the field returns; the payment already collected is kept (no year-end clawback for expiry). |
| Second cycle | Re-enrollment next year works after the sweep; re-enrollment in the same year works after termination (mint).
| Economic viability | Not established. Free source arithmetic: an easement payment is 6,500 cents/acre; a hunting lease 2,500. Whether either beats the crop contribution on the opening 40-acre lease is a per-field, per-weather question with no committed fixed-seed run in this audit. |

Stage 7 verdict: **partially functional**. Technical support is real end-to-end, but the once-per-year payment invariant fails (Critical CL-1), and economic viability is unproven.

## Technical support vs economic viability

- Technical support: enrollment -> duty -> breach/terminate -> expiry all mutate and settle state through registered tools and Night passes.
- Economic viability: **unknown** in this audit. The persona is not structurally forced to lose money (the payment is income with no cash cost), but the churn exploit is the only strongly profitable path found and must be closed, not relied on.
