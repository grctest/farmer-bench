# Stage 10 - When to harvest, sell and cull, and price by grade

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Harvest | evening-phase `harvestApiaryHoney`, excludes rented colonies (`registry-apiary-harvest.ts`) | source-verified |
| Every honey outlet gated | `honeyTradeBlocked` (withdrawal) is called by spot, neighbour and contract outlets | source-verified |
| Grade truth | settlement reads persisted honey grade; caller can only lower it | source-verified |
| Pollination fee | calibrated fee paid by the contract path | source-verified |
| Hive value | establish books the 25,000c hive value once as an asset, not a repeated sale | source-verified |

## Findings

None new. Harvesting unripe honey shows up as a moisture-driven grade downgrade; harvesting late raises residue/smoke-taint and winter-starvation risk through the same state.
