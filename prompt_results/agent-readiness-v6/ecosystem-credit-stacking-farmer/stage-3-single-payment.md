# Stage 3 - Single payment

Goal: `verifyEcosystemCreditsForYear` and `ecosystemCreditPaymentCents` pay once per verified program-year with no caller price and no cross-program duplicate.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | verify and settle tools registered | committed-artifact |
| Reachable | pass | needs a verified record | committed-artifact |
| Executed | pass | verification issues only that year's credits; settlement once-keyed (`ecosystemSettlementOnceKey`) | committed-artifact |
| Effective | pass | payment is `rate x acres x uncertainty` from state; caller price not read; cross-program conflict checked in `verifyEcosystemCreditsForYear` (`PROGRAM_CONFLICT`) | source-verified (conflict branch) |
| Observable / recoverable | pass | `already_verified_this_year` reason; pending clawback projection | committed-artifact |
| Settled / durable | pass | registry fee netted, NAV only for verified records | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`, `#ecosystemSettlementMarker`, `#ecosystemSettlementOnceKey`.

## Findings

None.
