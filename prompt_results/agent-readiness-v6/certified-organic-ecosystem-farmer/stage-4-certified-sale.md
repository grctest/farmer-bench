# Stage 4 - Certified sale

Goal: sell a certified crop through every outlet, with `resolveCertificationSale` and `certificationRecordsComplete` paying the premium only for eligible crops with complete records, caller prices unable to override it, and the same gate at every outlet.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_spot`, `sell_direct`, `settle_elevator`, specialty/marketing contracts | committed-artifact |
| Reachable | pass | needs a lot and a certified application for the crop | committed-artifact |
| Executed | pass | spot calls `resolveCertificationSale` before settlement; premium computed once | committed-artifact |
| Effective | pass | incomplete records or suspended status zero the premium even while a definition is active; channel switching cannot escape | committed-artifact |
| Observable / recoverable | pass | status readout explains records missing; reinstatement is a paid path | committed-artifact |
| Settled / durable | pass | premium posts once inside the sale; no second multiplier in the reader | committed-artifact |

## Trace

- Tools: `sell_spot`, `sell_direct`, `settle_elevator`, contract outlets.
- Owner symbols: `src/farmbench/engine/certifications.ts#resolveCertificationSale`, `#certificationRecordsComplete`, `#certificationPremiumPct`, `#certificationOutletMatches`.
- Ledger/NAV: sale cash + premium.

## Findings

None confirmed.
