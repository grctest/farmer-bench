# Stage 10 - Settlement, ledger and NAV

Verdict: **Partially functional.** Fees and premiums settle once through the ledger, but the certification NAV proxy counts the expensed fee again.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Enrollment fee posts once per application | `registry/certification.ts:196-212`; idempotent `ALREADY_ENROLLED` gate | source-verified |
| Reinstatement fee posts once per call | `registry/compliance.ts:1140-1160` | source-verified |
| Fraud fine posts once per caught claim | `settleCertificationFraudFines` marks the violations inspected (`:640-652`) | source-verified |
| Premium reaches cash through the sale price | `registry/markets.ts:842-848` -> `sellSpotLot` | source-verified |
| Cash is updated from the ledger in the same handler | `registry/certification.ts:223-226`; `registry/markets.ts` sale state | source-verified |
| NAV includes certification status | `scoring.ts:893-901` (`certificationNavCents`) | source-verified |
| NAV adds the fee for certified and subtracts it for suspended | same lines | source-verified |
| State persists across ticks and years | applications are ordinary state; transition dates are absolute ordinals | source-verified |

## Trace

Fee -> `marketing` debit / `cash` credit -> cash. Premium -> sale proceeds. NAV -> `computeNav` sums `certificationNavCents` per status.

## Notes

- No double-payment of the premium was found: it is a price multiplier on one sale.
- CERT-07 covers the NAV proxy ambiguity.
