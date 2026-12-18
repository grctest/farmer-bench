# Stage 9 - When to sell, and price by quality

**Verdict: partially functional.** Maturity, withdrawal and grade gates are enforced from persisted state and a caller cannot override them, but the outlets disagree on what a broiler is worth, with the simplest outlet paying the most. Findings: **BR-10 (High), BR-11 (Low), BR-08 (Medium, cross-referenced)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=sell`, `cull_livestock`, `send_to_processing`, `process_livestock`, `sell_product`, `manage_livestock_depth` auction. |
| Reachable | pass | All outlets are registered; live/auction and cull are documented to bypass market maturity only, not disease/quarantine/withdrawal. |
| Executed | pass | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is called by every live and product outlet; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` derives the broiler cull class from weight and health. |
| Effective | partial | Grade and dock are state-derived and shared, and `applyLateSaleDiscountCents` prices lateness. But the live cull quote applies the full meat price per *live* kg (287c/kg) while the processor applies 72% dressing, so the ungraded outlet dominates (BR-10). |
| Observable | pass | Results publish `cullClass`, `reason`, `priceCentsPerHead`, `ignoredArgs`, `lateSaleFeedWaste`, grade and multipliers; `get_cull_quote` is a read-only quote. |
| Settled | pass | Live sale posts cash once through `recordSale`/`livestockSaleBookValueEntries`; processing books a receivable collected at pickup; the product sale posts cash once. |
| Repeatable | pass | Partial sales retire tracked ids and cannot resell them. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock action=sell`; `send_to_processing`; `process_livestock`; `sell_product` | source-verified | Caller price/grade/weight args are ignored and echoed. |
| Availability | herd present; `sell_product` also on processed goods. | source-verified | - |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, `#cullQuoteForHerd`, `#liveSaleListedPriceCentsPerHead`, `#liveHeadSaleGateBlock`; `registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Live price = weight x 287c/kg x condition factor x welfare multiplier. |
| Engine mutation | head/value removal, movement rows, scheduled processing item, inventory lot | source-verified | `removeHeadAndValue` retires animal ids. |
| Scheduler/Night caller | Night processing pickup (`processorPickupOutcome`) settles the receivable; `advanceProcessingNight` | source-verified | - |
| Persisted state/invariants | sale movements, batch counts follow remaining head, processor slot ledger | source-verified | A sold batch cannot be resold (ids retired). |
| Observation | sale result data; `HERD_ATTRITION`; `cohortStatus.readyForMarket` | source-verified | No late-window alert (BR-08).
| Ledger/NAV | `postLedgerEntry` sale entries; receivable then cash | source-verified | Herd book value is removed at the same time. |

## Source-derived price table at 3.5 kg, grade A, condition 5 (cents/head)

| Outlet | Basis | Value |
|---|---|---|
| `send_to_processing` | 7.716 lb x 0.72 x 130c | 722 |
| `process_livestock` + `sell_product` | 7.716 lb live x 130c | 1,003 |
| `manage_livestock action=sell` (live cull) | 3.5 kg x 287c/kg x 1.0 | 1,005 |
| grade B processor | x0.9 | 664 |
| grade C processor | x0.72 | 563 |
| processing grade | x0.4 | 469 |

These are source arithmetic at catalog prices, not a fixed-seed run. They show the graded meat outlet is the lowest-paying destination at the same persisted weight.

## Findings

- **BR-10 (High)** - three weight/price bases for one bird.
- **BR-11 (Low)** - product-sale pickup bypasses the broiler maturity gate.

## Notes

- Too early: `IMMATURE_BATCH` reports days and kg remaining on the processing outlets; the live/auction outlets may sell immature stock at its current (lighter) value.
- Too late: feed continues to be consumed after the weight plateau (~day 57) with no gain; the 5% late-sale haircut starts after day 77.
- Not re-probed: an actual sale.
