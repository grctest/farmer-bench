# Gate 8 - Valued and refused correctly

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `send_to_processing` (`species`, `herdId`, `headCount`, `pickupDay`, `transportCondition`, `transportHours`); `manage_livestock action=processor_delivery`; `process_livestock` (`product=meat-chicken`); `cull_livestock`; `manage_livestock action=sell`; `action=auction`; `sell_product` (`product=meat-chicken`, `qty`, `head`, `channel=processor`) |
| Registration/availability predicate | Processor tools `M/A/E`; product sale `M/A/E` |
| Handler | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, `sell_product`); `registry-livestock-depth.ts#manageLivestockDepth`; `registry/animal-care.ts#animalCareEntries`; `registry-livestock.ts#sellLivestock` |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `#processorDeliveryAcceptance`, `#processorWeightBounds`, `#applyLateSaleDiscountCents`, `#processorDeliverySlots`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Scheduler/Night caller | Processor pickup rows are `kind:'processing'` in `state.scheduled`; settled in `market-system.ts#settleDueProcessing`; pickup misses handled in the livestock system (`processorPickupOutcome`) |
| Persisted state | Herd head/value, death/sale/processing movements, `processorSlotLedger`, `processorDeliveryUsage`, scheduled rows, inventory `meat-chicken` lots with `processingQuality`/`grade`, receivables, cash, buyer standing |
| Observation/alert | `IMMATURE_BATCH` days/kg remaining; `DELIVERY_REJECTED` reasons; `NO_DELIVERY_SLOT`; `lateSaleFeedWaste`/`lateSaleDiscountCents`; `poultryNextActions` |
| Recovery action | Feed to weight, wait for age, treat/withdraw, thin the herd, book another day |
| Buyer/disposal gate | Single gate: clinical sickness -> arrival standstill -> quarantine -> material vector -> control zone -> withdrawal -> deadstock -> certificate -> broiler maturity. Processor adds welfare floor 50, weight bounds, slot ledger. |
| Ledger/NAV settlement | `livestockSaleBookValueEntries`: proceeds debit (cash/receivables), livestock/inventory credits, losses and `livestock_sales` margin; receivable settles later |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#BROILER_MIN_MARKET_DAYS` (`49`), `#BROILER_LATE_SALE_AFTER_DAYS` (`14`), `#livestockSaleGate` (maturity branch lines 707-738); `src/farmbench/engine/livestock-processing.ts#PROCESSOR_LATE_SALE_DISCOUNT_SHARE` (`0.05`) |
| Evidence class | source-verified |

Correctness evidence:

- Grade, weight, health and withdrawal all come from persisted herd/lot state; caller `grade`, `avgWeightKg`, `minWeightKg`, `maxWeightKg`, `capacityHead`, `dailyCapacityHead` are echoed as ignored (`markets.ts` 1726-1736).
- The maturity branch is skipped only when `allowImmatureLiveSale === true`; the late flag `ageDays > 63 + 14` is derived from `herd.daysSinceBirth` and cannot be set by a label.
- A `meat-chicken` lot re-derives its grade at sale from `processingQuality` (`registry-livestock-sales.ts` 664-669), so a lot label cannot upgrade a docked carcass.
- Processor slot booking is per processor/day (`processorSlotLedgerKey`), and an over-capacity load is refused before `removeHeadAndValue`.

Defects: product-sale pickup still passes `allowImmatureLiveSale: true` (BR-11, prior BR-04); `process_livestock` drops a posted evasion fine (BR-04); the product outlet prices live weight at the meat price while the processor applies 72% dressing (BR-10).

Result: **PASS with caveats**.
