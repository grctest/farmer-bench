# Stage 5 — Cull outlets

**Gate verdict: Partially functional.** Every live-animal, auction, processor, product-lot and carcass outlet funnels through the single authoritative `livestockSaleGate`, with engine-derived fees, finite processor slots and receivables. But the deadstock refusal advertises a tool that cannot clear it (F2, Medium), `cull_livestock` has no settlement-matching pre-trade quote (F3, Low), and two handlers drop the gate's enabling hint on refusal (F6, Low).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| All outlets call the same gate | source-verified | `livestockSaleGate` callers: `registry-livestock.ts:2648` (sell/cull), `registry-livestock-sales.ts:419,1392` (product), `registry-livestock-depth.ts:285,528` (auction/processor_delivery), `animal-care.ts:1283` (process), `markets.ts:1533` (send_to_processing) |
| Cull class / value state-derived; caller prices ignored at cull and auction | source-verified | `animal-care.ts:1054-1076`, `registry-livestock-depth.ts:141 auctionBookValueCentsPerHead`, ignored auction args at 396-402 |
| Auction fees engine-derived; spread fraction published | source-verified | `engine/livestock-processing.ts#auctionFeeSchedule` (541), `#AUCTION_BID_SPREAD_FRACTION`=0.16 (42), `AUCTION_BASE_COMMISSION_BPS`=200, yardage 150c (45-48) |
| Processor slots finite, state-scaled, single-writer | source-verified | `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`=500 (51), `processorDailyCapacity` (73), `processorCapacityGate` (108), `processorSlotLedgerKey` (179), `withProcessorSlotBooking` (227), `processorDeliverySlots` (807) |
| Pickup receivables survive year rollover and cash settlement | source-verified | `engine/livestock-processing.ts#processorPickupFromSale` (489); `market-system.ts#settleDueProcessing` Night |
| Single head/value write-down across outlets | source-verified | `engine/livestock-value.ts#removeHeadAndValue` (140); `livestockWriteOffEntries` (448) |
| Processor welfare floor = `WELFARE_MINIMUM_STANDARD` (50) | source-verified | `livestock-processing.ts#DELIVERY_WELFARE_FLOOR` (481), acceptance check (911); `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` (21, canonical 50 at `livestock-constants.ts:8`) |
| Deadstock enabling tool is `manage_livestock action:depopulate` | source-verified | `livestock-sale-gate.ts#livestockSaleEnablingTool` line 134 |
| Depopulate removes live head, not dead individuals | source-verified | `tools/livestock/registry-livestock-followups.ts#depopulateFollowup` line 598 `removeHeadAndValue(herd, plan.headCount, {status:'culled'})` |
| Real deadstock remedy is `husbandry_task task=dispose` (filters dead individuals) | source-verified | `tools/registry/animal-care.ts:772-789` filters `animal.status/healthStatus !== 'dead'` after paid pickup |
| `send_to_processing`/`process_livestock` refusals omit `enablingTool` | source-verified | `markets.ts:1538-1564`, `animal-care.ts:1291-1313` (no enablingTool in data) |
| No pre-trade quote matching `cull_livestock` settlement | source-verified | `animal-care.ts:1068` uses `defaultCullPriceCentsPerHead × transport`; `quotes.ts#get_cull_quote` uses `cullPriceCurve` with caller class/monthsLate (463-467) |

## Complete trace

- **Public tools / schema.** `cull_livestock` (order 92, M/A/E), `manage_livestock action:sell|auction|processor_delivery` (order 81), `send_to_processing` (markets, M/A/E), `process_livestock` (order 92.5), `sell_product` (livestock-only but also value-added), `get_cull_quote`/`get_auction_quote`/`get_processor_queue` (read-only).
- **Registration / availability.** `cull_livestock`, `process_livestock`, `manage_livestock` gated by livestock domain/available; `send_to_processing` and `sell_product` in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1041`); `get_processor_queue` phase `*`.
- **Handler / engine mutation.** `cull_livestock` → `liveHeadSaleGateBlock` → `removeHead` → `recordSale`; auction → `auctionSale` with `auctionBidsForState`/`auctionFeeSchedule`; processor delivery → `withProcessorSlotBooking` before `removeHeadAndValue` → `processorPickupFromSale` scheduled receivable; `send_to_processing` → gate → carcass lot settlement.
- **Scheduler / Night caller.** `settleDueProcessing` (`market-system.ts`) settles scheduled pickup receivables on Night; processor capacity usage keyed by calendar day (`processorUsageKey`); `settleDueProcessing` shares the crop-year rollover via `processorPickupFromSale`.
- **Persisted state / invariants.** `processorDeliveryUsage`, `processorSlotLedger`, `movements`, genetics `status:'culled'`; checked by `assertStateInvariants`, `assertLivestock`, `assertLedgerBalanced`.
- **Observation / alert.** `SalesCullObservation.readQuoteCentsPerHead`; `get_processor_queue` remaining slots; refusal codes stable (`LIVESTOCK_SALE_GATE_CODES`) with enabling hints — except F2 wrong hint and F6 omitted hints.
- **Ledger / NAV.** `cullSettlementCents` shares fee/spread breakdown; all postings balanced via `postLedgerEntry`; removed book value written off once; receivables counted in NAV until settled.
- **Exact source symbols.** `livestock-sale-gate.ts#livestockSaleGate` / `#livestockSaleEnablingTool`, `livestock-processing.ts#auctionFeeSchedule`/`#processorDeliverySlots`/`#processorPickupFromSale`, `registry-livestock-depth.ts#manageLivestockDepth`, `animal-care.ts#cull_livestock`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ✗ (F2/F3/F6), Settled ✓, Repeatable ✓.

**Open findings:** F2 (Medium), F3 (Low), F6 (Low).
