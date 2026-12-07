# Stage 6 - Opportunity cost

Goal: compare the posted annual payment with foregone crop contribution on
the same acres and verify caller assumptions cannot replace state-derived
payment or restriction truth.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_profit_levers`, status bands |
| Reachable | Pass | Read-only |
| Executed | Pass | `landEnterpriseOpportunityRelevance` (`land-enterprises.ts:707-718`) |
| Effective | Pass | Payment is `round(acres * published band)`; no caller price (`:205-207`) |
| Observable/recoverable | Pass | Bands and croppable acres published (`:85-107`, `:665-677`) |
| Settled/durable | Pass | State-derived |
| Repeatable/economical | Partial | Opportunity cost must be measured against real crop margin |

## Trace

- Payment authority is the enrollment band (`publishedLandEnterpriseBands`
  returns `paymentAuthority: 'enrollment'`, `:94-105`).
- Acres are validated against the field (`:181-183`) and stored as the
  rounded entered value (`:208`).
- Croppable acres are `field.acres - enrolledAcres` (`:39-44`).
- Opportunity relevance is 25 with an active enrollment, 30 when a field is
  still plantable, else 0 (`:707-718`).
- Source symbols: `#publishedLandEnterpriseBands`,
  `#landEnterpriseOpportunityRelevance`.
- Evidence class: source-verified.

## Notes

- A caller cannot set the payment or the restriction; both derive from the
  published profile and the field state. This stage is functional.
- The comparison itself (payment vs crop margin) is an economic question and
  is left to stage 7.
