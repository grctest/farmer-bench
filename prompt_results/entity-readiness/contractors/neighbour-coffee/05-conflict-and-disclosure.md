# Stage 5 - Conflict and disclosure

Verdict: **Functional, with one Low label drift**.

## Claim under test

`sellsRecommendation: false` is honoured and the source's conflict status is published alongside
the paid advice sources so the agent can compare them.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Profile declares no conflict | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` line 63: `sellsRecommendation: false` | source-verified |
| Observation carries the conflict flag | `adviceObservation` 482: `conflictOfInterest: source.sellsRecommendation`; interface 430-431 | source-verified |
| All sources are listed together with their conflict flag | `info-advice.ts` 361-377: every `PUBLISHED_ADVICE_SOURCES` entry with `conflictOfInterest` | source-verified |
| Read response repeats the flag | 768: `conflictOfInterest: source.sellsRecommendation` | source-verified |
| Conflict discount applied | `src/farmbench/engine/info-network.ts#adviceConflictDiscount` (495-498) used in `adviceQualityMultiplier` (506-514) | source-verified |
| Buying advice is standing-neutral | 745 `standingEffect: 'none'`; delivered signal `standingEffect: 'none'` (market-advice.ts 414) | source-verified |

## Findings

### NC-09 (Low) - `coveredBySubscription` is true for inherently free sources

`info-advice.ts` 370-376 computes `coveredBySubscription` as `advisedVisitCostCents(...) === 0`.
For `neighbour_coffee` the visit cost is already 0 with no subscription, so the comparison list
tells an agent this source is covered by a subscription when none exists. It does not change any
charge, but it is a misleading conflict/subscription disclosure next to the paid sources.

Fix: derive the flag from an actual covering active subscription
(`activeSubscriptions(...).some(s => s.coveredSourceIds.includes(source.id))`) and expose the
inherent zero price separately.

Positive regression: neighbour read with no subscriptions -> `coveredBySubscription: false`.
Negative regression: market analyst with `market_news` -> `coveredBySubscription: true`.
