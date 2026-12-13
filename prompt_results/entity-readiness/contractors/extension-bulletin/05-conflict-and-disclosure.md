# Stage 5 - Conflict and disclosure

Verdict: **Functional, with one Low label drift**.

## Claim under test

`sellsRecommendation: false` is honoured and the source's conflict status is published alongside
the paid advice sources so the agent can compare them.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Profile declares no conflict | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` line 73 | source-verified |
| Observation carries the flag | `#adviceObservation` 482; interface 430-431 | source-verified |
| All sources listed with conflict flags | `info-advice.ts` 361-377 | source-verified |
| Read repeats the flag | 768 | source-verified |
| Conflict discount | `info-network.ts#adviceConflictDiscount` (495-498) in `#adviceQualityMultiplier` (506-514) | source-verified |
| Standing-neutral | `standingEffect: 'none'` (745; delivered at `market-advice.ts` 414) | source-verified |

## Findings

### EB-09 (Low) - `coveredBySubscription` is true for an inherently free source

`info-advice.ts` 370-376 sets `coveredBySubscription` when the marginal visit cost is 0. The
extension source costs 0 with no subscription, so the comparison list claims a subscription
coverage that does not exist.

Fix: derive the flag from an actual covering active subscription and expose the inherent zero
price separately. Positive: extension, no subscriptions -> `false`. Negative: analyst with
`market_news` -> `true`.
