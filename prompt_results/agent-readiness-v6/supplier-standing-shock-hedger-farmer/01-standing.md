# Stage 1 - Standing

Input-supplier standing is one persisted score written by settlement and cancellation, read by quote and order pricing; no tool accepts a caller score.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read authority | `get_input_market`, `order_input` | `marketInputToolEntries` | Quote/order handlers | `getInputSupplierReputationScore(state, supplier.id)` | - | Reads `state.reputation.counterparties[input_supplier:<id>]` | Quote publishes the multiplier and shock/strike outcomes | - | `src/farmbench/engine/reputation.ts#getInputSupplierReputationScore`, `#inputSupplierReputationKey` | source-verified |
| Write on settlement | `order_input` | Same | `placeInputOrder` | `withSupplierSettlementStanding(resultState, orderId, costCents, supplier.id)` - +2 if cost >= 50,000c else +1 | - | Marker `input_supplier_settled:<orderId>` in `programsState.applications`; a replay earns nothing | Result `supplierStandingDelta` | Cash posted at order | `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`; `src/farmbench/engine/input-market.ts:977-985` | source-verified |
| Write on cancellation | `cancel_input_order` | Same | `cancelInputOrder` | Docks once (`-1`) behind `input_supplier_cancelled:<orderId>` | - | Marker prevents a second dock | Result `supplierStandingDelta` | Refund / restocking fee | `src/farmbench/engine/input-market.ts:453-507` | source-verified |
| No attestation | Schema has no standing field | - | - | Score never comes from arguments | - | - | - | - | `src/farmbench/tools/registry/market-input-quote.ts`; `src/farmbench/engine/input-market.ts` | source-verified |
| Price effect | `order_input` quote | Same | `placeInputOrder` | `unitPrice x reputationServiceFeeMultiplier(score)` (neutral 50 = 1) | - | - | - | - | `src/farmbench/engine/input-market.ts:688-689,799-802` | source-verified |

## Walk decision

- Standing is derived from persisted settlement history, not a caller claim:
  **present**.
- Fully functional: **yes**.
