# Stage 1 — Orientation

Check: Does `buildObservation` surface components, SCC tier, grade and cold-chain status before sale?

## What works

Herd observability publishes `bulkScc`, `milkFatPct` and `milkProteinPct` (`src/farmbench/tools/registry/observability.ts:1445-1447`), and animal views expose `scc` (`:1397-1415`). `deriveMilkComponents` is live in the sale path (`registry-livestock-sales.ts:942-953`). [[lat.md/livestock#Dairy and processing]]

## What is broken or missing for an AI agent

The persona sales slices in `buildObservation` (`observe.ts:2280-2287`, `observe-views.ts:601`) contain no `milkGrade`, SCC tier or tank-temperature field; `milkGrade` appears only as a sale-result field (`registry-livestock-sales.ts:967-971`). An agent cannot see the payable multiplier before calling the sale tool.

## How to fix

Add a dairy sale slice with `milkGrade`, `netMultiplier`, `bulkScc`, `tankTempC`, `dumpShare` and enabling tool `sell_product`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
