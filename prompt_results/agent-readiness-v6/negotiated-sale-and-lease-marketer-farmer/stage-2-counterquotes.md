# Stage 2 - Counterquotes

Goal: `submitNegotiationOffer` returns bounded counterquotes from state and relationship, not a caller-chosen price.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `submit_negotiation_offer` tool | committed-artifact |
| Reachable | pass | needs an open session |
| Executed | pass | `submitNegotiationOffer` returns `INVALID`, `REFUSED`, `EXPIRED`, `COUNTERED` or `ACCEPTED` | committed-artifact |
| Effective | pass | acceptance compared with the hidden reservation; counterquote from `openingCounterQuoteCents`/`counterQuoteForRound` | committed-artifact |
| Observable / recoverable | pass | session offers visible without reservation | committed-artifact |
| Settled / durable | pass | rounds bounded by `maxRounds`; refused at the limit | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` (391), `#openingCounterQuoteCents`, `#counterQuoteForRound`, `#seededReservationPriceCents`.

## Findings

None.
