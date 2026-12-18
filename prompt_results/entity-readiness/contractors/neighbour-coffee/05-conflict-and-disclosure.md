# Stage 5 - Conflict and disclosure

**Question:** is `sellsRecommendation: false` honoured, and is the source's conflict status published
alongside the paid advice sources so an agent can compare them?

**Run record:** seed `farmbench-audit-neighbour-coffee-2026`, ruleset `realism_v1`, opening scenario
`standard`, horizon 365 days / 1,460 ticks. **Runtime not re-probed.**

## Evidence matrix

| # | Gate / check | Expected | Observed in current source | Class | Verdict |
|---|---|---|---|---|---|
| 1 | Effective: no conflict discount for `neighbour_coffee` | discount 1 | `src/farmbench/engine/info-network.ts#adviceConflictDiscount` returns `sellsRecommendation ? 0.9 : 1` = 1 | source-verified | Pass |
| 2 | Effective: conflict flag reaches the read | `conflictOfInterest: false` | `AdviceObservation.conflictOfInterest` = `source.sellsRecommendation`; the tool result carries the `observation` object | source-verified | Pass |
| 3 | Observable: conflict published with every source | comparison table | the `sources` array in `get_advice` maps all eight rows with `conflictOfInterest`; `buildObservation`'s `adviceSources` maps all eight with `sellsRecommendation` (`src/farmbench/engine/observe.ts`) | source-verified | Pass |
| 4 | Effective: recommendation-selling sources are discounted | 0.9 for `crop_consultant`, `equipment_dealer` | `sellsRecommendation: true` for those two rows; quality multiplier multiplies by 0.9 | source-verified | Pass |
| 5 | Effective: buying advice changes no standing | no reputation mutation | the handler writes only advice state, hours and (for paid sources) a professional-fee posting; `topic: 'buyer_reputation'` calls `src/farmbench/engine/market-advice.ts#adviceTopicTruth` (read-only `reputationReport`) and `standingEffect: 'none'` is returned | source-verified | Pass |
| 6 | Observable: subscription conflicts disclosed | advisory-desk description | `SUBSCRIPTION_CATALOG.advisory_desk` covers `farm_lender` and `equipment_dealer` and its description says "with a conflict disclosure" (`src/farmbench/engine/info-subscriptions.ts`) | source-verified | Pass |
| 7 | Disclosure labels are honest | no false coverage | `coveredBySubscription`/`subscriptionWaiver` are true for every zero-fee source even with no subscription | source-verified | **Fail - NC-13** |
| 8 | Observable: conflict is distinguishable from bias | separate fields | `conflictOfInterest` is separate from `bias` (0.08 for the non-conflicted neighbour); the confidence label uses accuracy only | source-verified | Pass |

## Full trace

- **Public tool / action and exact schema:** `get_advice`; declared args (stage 1).
- **Registration and availability predicate:** one entry, phase `'*'`, no state predicate.
- **Handler:** `info-advice.ts` - `sources` array and the read result both expose the conflict flag.
- **Engine mutation:** `info-network.ts#adviceConflictDiscount`, `#adviceBiasScore`,
  `#adviceQualityMultiplier`.
- **Scheduler / Night caller:** none for conflict disclosure.
- **Persisted state and invariants:** the flag is a code constant; the persisted read carries no conflict
  field (the observation object is returned but only value/errorBand are stored in `AdviceRead`).
- **Observation / alert:** `observe.ts` info view `adviceSources[].sellsRecommendation`; delivered
  signal view carries `conflictOfInterest` through `AdviceObservation`.
- **Ledger / NAV settlement:** none.
- **Exact source symbols:** `src/farmbench/engine/info-network.ts#AdviceSource.sellsRecommendation`,
  `#adviceConflictDiscount`, `#adviceQualityMultiplier`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`;
  `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`.
- **Evidence class:** source-verified.

## Assessment

**Pass.** `neighbour_coffee` is non-conflicted and the engine treats it that way; every source's conflict
flag is published beside the others in both the tool and the observation. The only disclosure defect on
this stage is the zero-cost "covered by subscription"/"subscription waiver" label (NC-13), which is a
labelling issue rather than a conflict-of-interest one.
