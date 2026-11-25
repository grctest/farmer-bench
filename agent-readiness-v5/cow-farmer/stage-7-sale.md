# Stage 7 — Sale

## Intent

`lat.md/livestock-systems.md#Movement, processing, and reportables`, `lat.md/compliance-trade.md#Food safety`, `lat.md/events-markets.md#Markets and prices`, and `prompts/02-cow-farmer.md` §3.7 require all cattle product aliases, live-animal processing, processor capacity, auction fees/reserve, movement certificates, standstill and withdrawal to settle consistently.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `sell_product milk` | Yes | Yes | Partial | Settles cash; tank/SCC/origin inconsistencies remain |
| `sell_product beef-calf` | Yes | Yes | Partial | Settles inventory; dairy-origin calves escape dairy gates |
| `sell_product cull-cow` | Yes | Yes | Yes/partial | Unified species gate covers dairy + beef; origin/traceability weak |
| `sell_product graded-carcass` | Yes | Yes | Partial | Settles fixed-grade, full-weight inventory value |
| `send_to_processing` | Yes | Yes | Partial | Unified sale gate and capacity work; future slots/fees incomplete |
| `manage_livestock auction` | Yes | Yes | Partial | Fees/reserve work; certificate gate bypassed |
| `manage_livestock processor_delivery` | Yes | Yes | Partial | Capacity/welfare work; certificate gate bypassed |
| `manage_livestock sell` | Yes | Yes | Partial | Standstill/withdrawal work; certificate gate bypassed |
| `process_livestock` | Yes | Yes | Partial | Unified gate and inventory mutation; dressing/grade wrong |

## What works

- All advertised cattle aliases can settle real inventory/cash after the appropriate lot exists. `process_livestock` mints the expected product lots (`src/farmbench/tools/registry/animal-care.ts:821`), and `sellLivestockProduct` removes inventory, posts balanced ledger entries and applies friction (`src/farmbench/tools/livestock/registry-livestock-sales.ts:189`; `src/farmbench/tools/registry/markets.ts:529`).
- `send_to_processing` now uses the authoritative `livestockSaleGate`, enforcing arrival standstill, quarantine, withdrawal and movement certificate prerequisites (`src/farmbench/tools/registry/markets.ts:947`; `src/farmbench/engine/livestock-sale-gate.ts:121`). The v3/v4 claim that this primary path bypasses the unified gate is fixed.
- Processor capacity is persisted in `processorDeliveryUsage`, and `get_processor_queue` reports used/remaining current-day capacity (`src/farmbench/tools/livestock/registry-livestock-depth.ts:72`; `src/farmbench/tools/registry/markets.ts:1264`).
- Auction commission, yardage, shrink, reserve and bid spread are real in the depth auction path (`src/farmbench/tools/livestock/registry-livestock-depth.ts:225`; `src/farmbench/engine/livestock-processing.ts:172`).
- Withdrawal and quarantine block sale/processing, and residue-test failures post real fines (`src/farmbench/tools/livestock/registry-livestock-sales.ts:358`).

## Broken or missing now

1. **H5 — the sale perimeter is still fragmented.** `manage_livestock sell`, `auction`, and `processor_delivery` implement their own arrival/quarantine/withdrawal checks but do not call `livestockSaleGate` or require a movement certificate (`src/farmbench/tools/livestock/registry-livestock.ts:1254`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:225`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:465`). A bought herd can be sold through those outlets after standstill without ever issuing a certificate.
2. **H5 — dairy-origin `beef-calf` escapes dairy gates.** `speciesIdsForLivestockProduct('beef-calf')` returns only `beef_cow_calf` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:99`), although dairy cows produce `beef-calf` and `process_livestock` permits it (`src/farmbench/tools/registry/animal-care.ts:853`). A lot processed from a dairy herd is later sold without checking that herd's quarantine/withdrawal; `PRODUCT_RESIDUE_SPECIES` has the same omission (`src/farmbench/engine/food-safety.ts:28`). Processed lots also lack an `origin.herdId`.
3. **H6 — future processor capacity is not reserved.** `send_to_processing` plans a future `pickupDay`, but reads/writes usage under the current day's key (`src/farmbench/tools/registry/markets.ts:980`, `src/farmbench/tools/registry/markets.ts:1171`). Multiple batches can book the same future day beyond 500 head. The queue also derives entries from live herds, whose sold head were already removed, so it cannot reconstruct the booked future load.
4. **H6 — processor fee/transport settlement is incomplete.** `send_to_processing` applies only a flat careful/standard/poor multiplier and no hours (`src/farmbench/tools/registry/markets.ts:1051`). It does not charge commission/yardage. The canonical `processorTransportSettlement` helper has no live caller (`src/farmbench/engine/livestock-processing.ts:595`).
5. **H7 — carcass conversion overvalues product.** `livestockProductLotAmounts` uses full live weight for `graded-carcass` and always-grade-A processing mints the lot (`src/farmbench/engine/animal-enterprises.ts:65`; `src/farmbench/tools/registry/animal-care.ts:973`), while the processor pays 62% dressing. This is a 61.3% valuation gap on the same animal.
6. **M4 — milk sale uses current herd quality, not lot quality.** Settlement re-derives fat/protein/SCC/tank from all current dairy herds (`src/farmbench/tools/livestock/registry-livestock-sales.ts:676`), ignoring the collected lot's origin and collection-day quality. A clean old lot can be discounted by a later sick herd, or a warm current tank can reject a previously cold lot.
7. **M5 — cattle bids do not feed sale pricing.** `manage_markets bid` cannot quote cattle because cattle has no market price key; `weight` advice is not consumed by any sale path (`src/farmbench/engine/market-rhythm.ts:137`).

## Exact fixes

- Route every live-animal outlet through `livestockSaleGate` and one shared settlement helper; return the same certificate/standstill/withdrawal data from all paths.
- Add `origin.herdId` to processed livestock lots and gate the actual source herd. Include `dairy_cow` in beef-calf species/residue maps.
- Reserve processor slots by `(pickupYearIndex, pickupDay)` and persist queue entries independently of live herd head. Make `get_processor_queue` report future bookings.
- Apply `auctionFeeSchedule`/processor commission and `processorTransportSettlement` to `send_to_processing`.
- Apply species dressing yields and state-derived carcass grade in `livestockProductLotAmounts`; reconcile inventory and processor values.
- Persist milk lot component/SCC/cold-chain evidence at collection and settle from that evidence.
- Connect cattle cash bids and weight-class premiums/discounts to the shared sale quote.

## Verdict

**Partial.** Cash and inventory settlement are real, and the primary processor gate was substantially fixed after v4. Compliance can still be bypassed through alternate outlets, future capacity is not reserved, and carcass/dairy-origin valuation is inconsistent.
