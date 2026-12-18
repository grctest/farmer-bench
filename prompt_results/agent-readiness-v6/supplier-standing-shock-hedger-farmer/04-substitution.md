# Stage 4 — Substitution

**Claim under test:** an alternate product restores the capped shortfall once and cannot mint extra inventory.

**Verdict: Fully functional with a documented nuance.** The live mechanism is a **provisional quantity recovery** on the same rationed product: when a shock lists substitutes, `rationedSupplyQuantity` adds a 50-percentage-point recovery to the rationing cap, bounded by `min(1, …)` so delivered quantity never exceeds the requested quantity. Substitute *names* are disclosed to the agent; no distinct substitute SKU is auto-ordered or minted into inventory. This matches the design doc wording ("recovers a provisional 50% of a shortfall when substitutes are listed"). Recorded as Low finding SUB-01 for honesty about the "alternate product" phrasing.

## Evidence matrix

| Gate | Evidence (current symbol) | Class |
|---|---|---|
| Exposed | `get_input_market` returns `substitutes` (from `supplyShockSubstitutes`), `rationingPct`, `available`, `shockIds`; `get_supply_shocks` returns active records including their `substitutes` arrays | source-verified |
| Reachable | Substitutes list for a product comes from active shocks affecting that category/SKU; committed catalog: fertilizer shock has `substitutes: ["manure"]`, grid shock `["generator"]` | committed-artifact + source-verified |
| Executed | `placeInputOrder` calls `rationedSupplyQuantity` with the disclosed substitutes and prices/posts at `fulfillable` | source-verified |
| Effective | `availableQuantity = desired × min(1, rationingPct/100 + recovery/100)`; `substituteUsed` is returned in the order result | source-verified |
| Observable/recoverable | Quote echoes `substitutes`; order echoes `substituteUsed`, `requestedQuantity`, `fulfilledQuantity`, `rationingPct`; `INPUT_ETA_REVISED` notice names the shock | source-verified |
| Settled/durable | The recovered quantity is the quantity of the scheduled `input_delivery` and later the inventory lot; no second settlement path exists | source-verified |
| Repeatable/economical | Hard bound `min(1, …)` prevents extra inventory; `revalidateSupplyShockExposure` applies the same helper once per started-shock event and refunds the reduced amount | source-verified |

## Complete end-to-end trace

**Public tool / action + schema.** `get_input_market` (order 74, phase `*`, readOnly), `get_supply_shocks` (order 118, phase `*`, readOnly), `order_input` (order 51, phase `M/A/E`, `inputActionSchema('order_input')`) — identical registration/availability facts to stages 1–2.

**Handler.** `inputMarketQuote` (`market-input-quote.ts`) computes `substitutes = supplyShockSubstitutes(activeShocks, shockCategory)`, `rationingPct = supplyShockRationingPct(...)`, and passes both into `rationedSupplyQuantity({desiredQuantity: stocked, rationingPct, substitutes})`. `placeInputOrder` repeats the same composition for `fulfillable`. `revalidateSupplyShockExposure` repeats it for already-scheduled deliveries when a shock starts.

**Engine mutation.**
- `engine/supply-shocks.ts#supplyShockSubstitutes` unions `record.substitutes` of active, category-matching shocks.
- `#rationedSupplyQuantity`: `recovery = substitutes.length > 0 ? (substituteRecoveryPct ?? 50) : 0`; `available = desired × min(1, rationingPct/100 + recovery/100)`; rounds to 3 decimals; returns `{availableQuantity, shortfallQuantity, substituteUsed: substitutes.length>0 && recovery>0}`.
- `placeInputOrder` sets `fulfillable = max(0, floor(rationed.availableQuantity))`, uses that as the `scheduled.quantity`, charges `unitPriceCents × fulfillable` less any qualifying bulk tier, and posts one ledger pair.
- `deliverDueInputOrders` mints exactly one inventory lot at `scheduled.quantity`; no code path mints a separate lot for a substitute name.

**Scheduler / Night caller.** Same as stage 2: `createSupplyShockSystem` in the standard system set; `deliverDueInputOrders` from `createMarketSystem`'s morning tick. `revalidateSupplyShockExposure` is invoked by `advanceSupplyShocks` only when `started.length > 0 || expired.length > 0`, so it is not re-applied on shock-free ticks.

**Persisted state / invariants.** `SupplyShockRecordState.substitutes` is bounded by `boundedStringArray(record.substitutes, 32)` in `assertSupplyShockRecord`. The scheduled order carries `quantity`, `unit`, `productId`, `inventoryLotId`; the delivered lot is keyed by `inventoryLotId` and `deliverDueInputOrders` throws if that id already exists (no double-mint).

**Observation / alert.** Quote fields `substitutes` and `rationingPct`; order fields `substituteUsed`, `requestedQuantity`, `fulfilledQuantity`; notice `INPUT_ETA_REVISED` from `inputsToolEntries` uses `activeRationingShock(...).shockId` only on a short fill. No `substituteUsed` notice is emitted by the engine itself; the agent reads it from the order result.

**Ledger / NAV settlement.** One `prepaid_expenses`/`cash` posting at order, one `inventory`/`prepaid_expenses` posting at delivery, both at the recovered-but-bounded quantity. NAV via inventory `valueCents` in `computeNav`; no phantom substitute asset enters NAV.

**Exact source symbols.** `engine/supply-shocks.ts#rationedSupplyQuantity`, `#supplyShockSubstitutes`, `#supplyShockRationingPct`, `#revalidateSupplyShockExposure`; `engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`; `tools/registry/market-input-quote.ts#inputMarketQuote`; `tools/registry/inputs.ts#inputsToolEntries`; `catalog/data/supply-shocks/shocks.json` (committed-artifact).

**Evidence class:** source-verified, with catalog substitute lists as committed-artifact.
