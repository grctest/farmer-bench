# Stage 1 - Identity, service ID and discovery

Verdict: **Functional.** The analyst row matches the published terms and is reachable through one advice tool.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Accuracy 0.60, bias 0.10, fee 50,000c, lag 1 day, 0.25 owner-hours | `info-network.ts#PUBLISHED_ADVICE_SOURCES:116-124` | source-verified |
| No seller conflict | `sellsRecommendation: false` (`:123`) | source-verified |
| Kind is analyst | `kind: 'analyst'` (`:118`) | source-verified |
| One advice tool entry | `registry/info-advice.ts:238` (`get_advice`) | source-verified |
| Schema admits source, topic and signal refs | `info-advice.ts:246-275`; `input-schema-fallbacks.ts:1383` | source-verified |
| No alias collapses the analyst into the dealer or weather service | source ids are distinct entries; topics are routed per source kind | source-verified |
| No-conflict posture is discoverable | `conflictOfInterest: source.sellsRecommendation` in the result (`:775`) | source-verified |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `get_advice` -> `adviceSource('market_analyst')` -> published row + grounded observation.

## Notes

- The analyst shares the `get_advice` tool with other sources but keeps its own id and terms.
