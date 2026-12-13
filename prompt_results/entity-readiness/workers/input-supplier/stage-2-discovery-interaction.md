# Stage 2 - Discovery and interaction

Question: can an agent discover `input_supplier` and initiate the documented interaction (an input-supplier purchase) through a public tool?

## Verdict

Fully functional. The purchase path (`order_input`), its cancellation, the quote board and the standing readout are all registered, provider-visible, phase-appropriately available and wired to real handlers.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Purchase tool registered once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` `order_input` (order 51, domain `inputs`, phase `M/A/E`) | source-verified | Pass |
| Purchase schema | `inputs.ts:164` `inputActionSchema('order_input')` -> `schema-extras.ts#schemaWithExtraArgs` over `fallbackArgKeysFor('order_input')`; product/quantity/supplier aliases are in the shared vocabulary | source-verified | Pass |
| Availability predicate | No `available`/`prerequisite` on `order_input`; only phase gate | source-verified | Pass |
| Handler | `inputs.ts:165-...` resolves product and supplier, validates variety/refuge, then calls `placeInputOrder` | source-verified | Pass |
| Engine mutation | `src/farmbench/engine/input-market.ts#placeInputOrder` (line 595): posts prepaid ledger, appends `input_delivery` scheduled item, credits supplier standing (lines 976-994) | source-verified | Pass (see NEW-01) |
| Delivery | `input-market.ts#deliverDueInputOrders` lines 1048+: Morning-phase delivery of due orders into inventory | source-verified | Pass |
| Cancellation tool | `inputs.ts` `cancel_input_order` (order 492) -> `input-market.ts#cancelInputOrder` lines 395-509 | source-verified | Pass |
| Quote/discovery tool | `markets.ts` `get_input_market` (order 74, phase `*`) -> `market-input-quote.ts#inputMarketQuote` | source-verified | Pass |
| Standing read tool | `community.ts` `get_reputation` (order 83, phase `*`) | source-verified | Pass |
| Unknown supplier/product rejected specifically | `inputs.ts:176-186`: `UNKNOWN_ID` with the offending id | source-verified | Pass |

## Trace

An agent discovers the supplier on the quote board (`get_input_market` rows carry `supplierId`, the applied `supplierStandingPriceMultiplier`, bulk tiers, ETA and shock/strike state) and reads its standing through `get_reputation`. It interacts by calling `order_input` with a catalog product (and optionally `supplier_id`); the handler validates the product, supplier, variety, refuge attestation and seed-lot options, then `placeInputOrder` prices the order from the persisted supplier score (`input-market.ts:686-692`), posts the prepaid cash entry, schedules next-morning delivery and credits standing. Delivery is a Morning-phase engine pass; cancellation is the agent's reverse action, refunding the prepaid amount less any seed restocking fee and docking standing once.

Every entry is provider-visible with no placeholder or shadow registration; there is exactly one registration per tool name (the registry throws on duplicates, `registry.ts#TOOL_BY_NAME`).

## Findings

See stage 3/5 for NEW-01 (the standing credit is booked at placement rather than delivery).
