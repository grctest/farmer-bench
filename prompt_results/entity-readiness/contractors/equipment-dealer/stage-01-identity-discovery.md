# Stage 1 - Identity, service ID and discovery

Verdict: **Functional.** The dealer source carries the published terms and is reachable once; the seller conflict is disclosed before the agent acts.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Dealer row: accuracy 0.65, bias 0.20, fee 0, lag 0, 0.25 owner-hours, sells what it recommends | `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:106-114` | source-verified |
| Source read through one authority | `adviceSource('equipment_dealer')` (`info-network.ts`) | source-verified |
| `get_advice` exposed once | `tools/registry/info-advice.ts:238` | source-verified |
| Conflict returned in the tool data | `registry/info-advice.ts:775` (`conflictOfInterest`) | source-verified |
| Accuracy and bias also returned | `:773-774` | source-verified |
| Advice is topic-scoped, not collapsed into another advisor | `topic` routing in `get_advice`; dealer is its own source id | source-verified |
| Exported schema admits the source and topic args | `input-schema-fallbacks.ts:1383` (`sourceId`, `source_id`, `recommendationId`) | source-verified |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `get_advice` -> `adviceSource` -> published source + observation.

## Notes

- The 0.65/0.20/0/0/0.25 values match the prompt exactly.
