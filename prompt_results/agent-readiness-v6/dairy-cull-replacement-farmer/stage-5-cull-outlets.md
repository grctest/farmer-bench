# Stage 5 - Cull outlets

Do `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock` and `sell_product` share slot capacity, fees, bid spreads, receivables, inventory lots and sale-gate parity?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Outlet | Tool | Gate | Payout | Fees / spread | Persisted | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Direct cull | `cull_livestock` | `liveHeadSaleGateBlock` | `defaultCullPriceCentsPerHead` (engine weight/condition; caller price echoed) | transport welfare multiplier, no caller transport | head removed, genetics retired, movement `sale` | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Live sale | `manage_livestock action=sell` | same gate + cull class/lateness | `cullQuoteForHerd` -> curve -> procedure + welfare multipliers | - | head removed | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Auction | `manage_livestock action=auction` | same gate | `auctionBidsAtSpread(AUCTION_BID_SPREAD_FRACTION)` | `auctionFeeSchedule` commission bps + yardage + shrink | auction listing seam | `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule`, `#AUCTION_BID_SPREAD_FRACTION` | source-verified |
| Processor delivery | `manage_livestock action=processor_delivery` / `send_to_processing` | same gate | `processorPickupFromSale` | slots (`processorDeliverySlots`, default 500 head/day) | processor queue, receivables | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `#processorPickupFromSale` | source-verified |
| Process | `process_livestock` | herd exists, carcass path | processed lot value | processing cost | inventory lot `processed_*` | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Product sale | `sell_product` | lot food-safety/withdrawal gate | catalog price | - | inventory -> cash | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestockProduct` | source-verified |
| Deadstock block | every live outlet | `DEADSTOCK_NOT_SALEABLE` | - | - | dead individuals | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Deadstock hint | rejection data | `enablingTool: manage_livestock action:depopulate` | - | - | - | `#livestockSaleEnablingTool` | source-verified |
| Depopulate | `manage_livestock action=depopulate` | `depopulationPlan` requires an **active reportable-disease standstill** plus a reason | indemnity (rate x value) and write-off | - | head removed; dead individuals kept unless the herd is fully removed | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` | source-verified |

## Findings

- **F2 (Medium): the deadstock rejection names an unusable remedy.** `DEADSTOCK_NOT_SALEABLE` points to `manage_livestock action:depopulate`, but depopulation requires an active reportable-disease standstill and (for a partial depopulation) leaves dead individual rows in place, so the gate stays closed. The actual remedy is `husbandry_task task=dispose` (which retires dead rows). Fix: return `husbandry_task action:dispose` (or `manage_predation action=dispose` for registered herds) from `livestockSaleEnablingTool`.
- **F3 (Low): no pre-trade quote for `cull_livestock`.** The published cull quote is explicitly for the sell outlet, while `cull_livestock` settles at a different formula (`defaultCullPriceCentsPerHead`, no cull-class curve, procedure or welfare adjustment), so the agent cannot compare that outlet before acting. Fix: expose the same read quote with an outlet label for the direct cull.
- Correct: auction commission/shrink/spread and processor slots are engine-derived; caller economics are ignored/echoed; every outlet goes through the shared gate, so no live outlet can move a dead animal.
