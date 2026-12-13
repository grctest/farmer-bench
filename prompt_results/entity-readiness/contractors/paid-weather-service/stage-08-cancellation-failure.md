# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Functional.** Refusals are specific, a lapsed subscription is non-destructive, and no path charges the fee while dropping the read.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Insufficient cash is specific | `INSUFFICIENT_FUNDS` with `requiredCents` (`registry/info-advice.ts:491-500`) | source-verified |
| Duplicate request is specific | `DUPLICATE_ADVICE_REQUEST` (`:480-490`) | source-verified |
| Stale forecast is specific | `STALE_ADVICE` (`:283-300`) | source-verified |
| Wrong phase: the read tool is `*`; work gates have their own phases | registry phases | source-verified |
| Subscription expiry is non-destructive and offers renewal | `expiredSubscriptionIds`/`inactiveOfferId`/`enablingTool: 'subscribe'` (`:411-425`) | source-verified |
| A zero-cost read is not blocked by negative cash | cash gate only when `visitCostCents > 0` (`:491`) | source-verified |
| Refusals leave cash and NAV intact | refusal branches return the original state | source-verified |
| No fee without a persisted read | the read is recorded in the same successful path as the fee | source-verified |

## Trace

Request -> refusals or paid read -> persisted read. Subscription expiry -> renewal offer.

## Notes

- No cancellation/refund of a paid read was found, which is the same non-refundable information-market posture as other sources.
