# Stage 6 - Settlement

Do auction/cull cash, processor receivables and `process_livestock` inventory lots flow through `sell_product` with fees posted once, pickups cleared once, cash matching the ledger, consistent inventory/head/value, and NAV without double counting?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Path | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Auction cash | `manage_livestock action=auction` | `cullSettlementCents` net proceeds | head removed, movement `sale` | immediate cash debit / livestock_sales credit (+ book value) | `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` | source-verified |
| Cull cash | `cull_livestock` | `defaultCullPriceCentsPerHead` x head x transport multiplier | head removed, genetics retired | cash | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Processor receivable | `send_to_processing`, `processor_delivery` | payout booked | `scheduled PROC-...` | receivables debit / livestock_sales credit | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |
| Pickup settlement | Night | `settleDueProcessing` (absolute-day due test) -> `settleProcessingItems` (cash debit / receivables credit, remove by id) | `scheduled` | balanced | `src/farmbench/engine/market-system.ts#settleDueProcessing` | source-verified |
| Processing lot | `process_livestock` | processed inventory lot with provenance | `inventory` `processed_*` | processing cost | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` | source-verified |
| Finished sale | `sell_product` | catalog price for processed lots | inventory -> cash | balanced | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| NAV | scoring | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` values surviving herds; inventory and receivables are separate NAV buckets | - | - | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Assessment

Receivables are posted once at delivery and cleared once at pickup by id; the absolute-day due test is cross-year safe; the cash mirror is updated from the ledger after each posting. Head/value removal uses the shared `removeHeadAndValue`, so herd value and head change together. No double count was found between the herd NAV and the processing receivable: the receivable is booked against `livestock_sales` with the removed book value, and the animals are gone from the herd. F1 (pickup-day capacity) is a routing defect, not a settlement double count.
