# Stage 2 - Ranking

Verdict: **Partially functional** - ranking is destination-blind and the field multiplier cannot reorder. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_variety_ranking {crop, remainingGdd?, frostRisk?, fieldId?}` registered once. |
| Reachable | pass | Any crop with registered varieties. |
| Executed | pass | `src/farmbench/engine/varieties.ts#rankVarieties` discounts maturity shortfall and frost risk; the tool calls `rankVarietiesCanonical` which merges engine and catalog varieties. |
| Effective | **partial** | `rankVarieties(cropId, remainingSeasonGdd, frostRisk)` takes no field or market destination. The tool applies `soilClassYieldMultiplier` *after* ranking by multiplying every choice's `expectedYieldFactor` by the same scalar, which preserves the order - so passing `fieldId` changes displayed values but never the ranking. No ranking decision is persisted.
| Observable / recoverable | pass | The assumptions block discloses what was applied. |
| Settled / durable | n/a | Nothing persists. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tool: `get_variety_ranking`.
- Engine: `rankVarieties`, `rankVarietiesCanonical`, `varietiesForCrop`, `rankCatalogVarieties`.
- Handler: `observe.ts:1632-1690`.
- Persisted state: none.
- Observation/alert: ranking payload.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

VS-01 in findings-and-fixes.md.
