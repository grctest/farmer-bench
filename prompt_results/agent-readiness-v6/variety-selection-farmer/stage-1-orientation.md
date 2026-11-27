# Stage 1: Orientation

## Verdict

**Partially functional.** Field status and market offers are separate reads; get_variety_ranking takes no field or destination, so fit is an agent-side join.

## Public surface and trace

- **Public tool / action:** get_field_status (*), get_variety_ranking (*), get_market_offers (*)
- **Exact schema / aliases:** get_variety_ranking args crop/cropId/crop_id, remainingGdd, frostRisk only; no fieldId/destination.
- **Registration & availability predicate:** observeToolEntries (tools/registry/observe.ts:297); get_variety_ranking at :1495, get_market_offers at :1550.
- **Handler:** get_variety_ranking invoke (observe.ts:1501) -> rankVarieties.
- **Engine mutation:** None.
- **Scheduler / Night caller:** N/A.
- **Persisted state & invariants:** Field soil/history state.
- **Observation / alert:** fieldDecisionProjection; variety ranking output.
- **Ledger / NAV settlement:** No cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Two observe tools (source-verified). |
| Reachable | No domain prerequisite (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Ranking is advisory only (source-verified). |
| Observable | Both reads available (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Ranking surface has no field/destination input | source-verified | tools/registry/observe.ts:1495-1526 |
| rankVarieties discounts maturity shortfall and cold risk | source-verified | engine/varieties.ts:197-235 |
| Market offers read separately by crop | source-verified | observe.ts:1550-1560 |

## Notes

No additional stage-specific notes.
