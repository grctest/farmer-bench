# Stage 7 — Sale

**Question:** Do milk lots via `sell_product`, `process_livestock` products, `send_to_processing`, live sale/auction/processor delivery use the same gates and post cash or receivables once?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Milk component pricing is applied at sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts:947` calls `milkComponentPricing` (`engine/dairy-operations.ts:727`) | source-verified | Pass |
| `process_livestock` mints beef-calf/cull-cow/graded-carcass lots | `src/farmbench/tools/registry/animal-care.ts:1020`; product mapping `engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` line 129 | source-verified | Pass |
| `send_to_processing` / processor queue uses receivables | `tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` | source-verified | Pass |
| Single sale gate across outlets | `engine/livestock-sale-gate.ts#livestockSaleGate` line 274; `lat.md/v6-remediation.md` states parity across all outlets | source-verified | Pass |
| Unique head/value write-down across outlets | `engine/livestock-value.ts#removeHeadAndValue` line 129, `#processedLotProvenance` line 204 | source-verified | Pass |
| Caller price keys ignored | `PRODUCT_PRICE_ARGS` and `ignoredArgs` in `sellLivestockProduct` (`lat.md/tool-plumbing.md`) | source-verified | Pass |
| Auction reserve/shrink are engine-derived | `AUCTION_RESERVE_FRACTION = 0.85`, `AUCTION_SHRINK_PCT = 2.5` in `registry-livestock-depth.ts` | source-verified | Pass |

## Trace

- **Tools:** `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock sell|auction|processor_delivery`, `manage_markets weight`.
- **Handler:** `sellLivestockProduct` (`registry-livestock-sales.ts:356`) resolves species via `speciesForLivestockProduct` (`:104`), applies grade/quality and the shared gate, posts once; caller price keys are echoed as ignored.
- **Engine mutation:** inventory decrement, cash/receivable post, proportional head/value write-down via `removeHeadAndValue`.
- **Observation:** sale result data plus `get_inventory`/`get_nav_breakdown`; deduction of movement certificate or standstill gates with enabling tools.
- **Ledger/NAV:** cash or receivable once; herd value write-down reconciles with the sale.

## What works

Milk price is derived from persisted components/SCC rather than a caller label, finished-good lots are minted with catalog prices, and one gate/one write-down enforce parity across spot, auction, processor and cull outlets. Auction reserve/shrink and processor capacity are engine-owned, so a caller cannot quote a better auction price.

## What is broken or missing

`send_to_processing` produces a receivable whose settlement day is not surfaced in the sale result, so an agent may mistake it for cash. Milk is sold as a product lot while live cattle sales are head-based; the two units can be conflated in `sell_product` argument naming. No runtime probe confirmed one-time posting across all outlets for a cattle-only season.

## Fix

Add `settlementKind: 'cash' | 'receivable'` and `dueDay` to all sale results, and document the head-vs-lb unit on the `sell_product` schema description.

## Regression scenarios

- **Positive:** sell a graded-carcass lot once → exact inventory decrement, one cash posting, one head write-down with preserved value.
- **Negative:** sell a cull cow inside a movement standstill → identical refusal code at `sell_product`, auction and processor delivery, with no cash or inventory mutation.
