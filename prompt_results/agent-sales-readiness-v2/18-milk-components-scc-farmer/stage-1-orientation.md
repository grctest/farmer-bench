# Stage 1 — Orientation

Question: does `buildObservation` surface components, SCC tier, grade and cold-chain status
before sale?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Tank temperature / dump share | `bulkTankObservation` (`dairy-operations.ts:372`) read at `observe.ts:557`, `observe-views.ts:2653/2676` | `tankTempC` and `dumpShare` exposed before sale. | source-verified |
| SCC score | `observe.ts:558-560` | `sccScore` field published for the herd. | source-verified |
| Components | persisted on the milk lot at collection (`milkFatPct`, `milkProteinPct`, `scc`, `netPriceMultiplier`) | Read by `settledMilkPricingFromLots` (`registry-livestock-sales.ts:309-335`). | source-verified |
| Grade | `milkGrade` (`dairy-operations.ts:614`) | Derived from the same multiplier; echoed in the sale response (`registry-livestock-sales.ts:1471-1472`). | source-verified |
| Enabling tool | sale response and tank read | Sale path returns `enablingTool` on blocks (`registry-livestock-sales.ts:882`). | source-verified |

## Trace

Cold-chain (tank temperature, dump share) and SCC are visible in observation before a sale.
Butterfat, protein and the settled multiplier are frozen on the lot at collection, so the agent
sees the terms it will be paid on rather than a live re-estimate that could disagree with
settlement. The sale response echoes the settled grade and spoilage share.

## Verdict: Functional
