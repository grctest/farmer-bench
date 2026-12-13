# Stage 12 - Profit and repeatability

Verdict: **Not established.** Economic value of insurance was not measured.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Premium cost is real and published | `insurance.ts#INSURANCE_RATES`; `rmaProducerPremiumCentsPerAcre`; subsidy `insuranceSubsidyCents` | source-verified |
| Indemnity is real and capped by policy terms | `indemnityCentsFromPolicy`; `claimPayoutCents` (non-crop) | source-verified |
| A second year requires renewal | `registry/insurance.ts:243-297` (renew sets coverage year/start day); `cropPolicyCoversDay` requires the coverage year |
| A denied-and-appealed path exists | `appeal_insurance_denial` + `insuranceAppealDecision` | source-verified |
| Neither a scripted reference nor one seed would establish profitability | prompt requirement; no run performed | historical |

## What would be needed

A fixed-seed 365-day run under a declared ruleset with a complete package of insured acres, at least one loss reported inside 72h, a denied claim and an accepted appeal, and a non-crop claim, recording premium paid, indemnity received, appeal payout and year-end NAV. No such run was performed.

## Notes

- Technical support and economics are separate: the loop is mostly supported (with INS-01..05), while the value of insurance remains unmeasured.
