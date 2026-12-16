# Stage 6 — Opportunity cost

Verdict: **fully functional**
Evidence: source-verified.

## Question
Is the posted annual payment compared against foregone crop contribution on the same acres, without caller assumptions replacing state truth?

## Trace

| Element | Value |
|---|---|
| Payment | state-derived `annualPaymentCents` from the published per-acre band and remaining days
| Foregone crop | the enrolled acres leave development only when fully committed (`cropFullyCommittedForField`), so the comparison is real for full enrollment and wrong for partial (CL-2)
| Caller input | no caller price/rate is accepted; only field, kind and acres
| Readout | status view publishes bands and active enrollments
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (payment truth); Observable pass; Settled pass; Repeatable pass.

## Note
Because the payment is prorated by remaining days, a late-year enrollment pays little; the opportunity-cost arithmetic is honest even though the re-enrollment loop (CL-1) is not.
