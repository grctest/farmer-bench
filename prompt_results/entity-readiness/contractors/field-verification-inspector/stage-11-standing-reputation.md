# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral beyond the credit.** Verification moves no reputation or standing band.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No reputation read or write in the verification path | `verification.ts` imports no reputation module; grep of the verify handlers shows none | source-verified |
| No buyer/standing band overrides an outcome | `evaluateVerificationCheck` reads condition, skill, effect data, readings | source-verified |
| The only economic effect is the credit/downstream costs | `cleanAuditCreditCents`; downstream pricing | source-verified |
| A failed inspection does not improve standing | nothing is written to standing | source-verified |
| Spray-card failure docks a neighbour's standing | `registry/scheduler.ts` drift branch (`neighbour.standing - 5`) | source-verified |

## Trace

Outcome -> credit or downstream cost; the only standing write is the neighbour drift hit on a spray-card failure, which is a penalty, not a reward.

## Notes

- Standing-neutrality is explicit and honest; it is flagged as requested, not as a defect.
