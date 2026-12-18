# Stage 1 — Standing

**Claim under test:** input-supplier standing is derived from persisted settlement history, not a caller claim.

**Verdict: Fully functional.** All seven gates pass in current source.

## Evidence matrix

| Gate | Evidence (current symbol) | Class |
|---|---|---|
| Exposed | `get_input_market` (`tools/registry/markets.ts#marketsToolEntries`, order 74, phase `*`, readOnly) publishes `supplierStandingPriceMultiplier`, `supplierStandingScore`; `order_input` / `cancel_input_order` (`tools/registry/inputs.ts#inputsToolEntries`) are provider-admitted | source-verified |
| Reachable | `placeInputOrder` checks cash (`INSUFFICIENT_FUNDS`) and resolves a catalog supplier via `product.supplier_id`; neutral unseen score = 50 (`DEFAULT_REPUTATION_SCORE`) | source-verified |
| Executed | One balanced ledger posting per order: `prepaid_expenses` debit, `cash` credit (`input-market.ts#placeInputOrder`) | source-verified |
| Effective | `getInputSupplierReputationScore` feeds `inputAvailability(orderStock, qty, supplierScore/100)` and `reputationServiceFeeMultiplier(score)` in **both** quote and order paths | source-verified |
| Observable/recoverable | Order result echoes `supplierStandingKey/Score/Delta`; quote echoes `supplierStandingPriceMultiplier`; cancellation returns `supplierStandingDelta` | source-verified |
| Settled/durable | Score lives in `state.reputation.counterparties`, validated by `assertReputation`; once-markers live in `programsState.applications` and survive save/load | source-verified |
| Repeatable/economical | `inputSupplierSettlementKey(orderId)` marker blocks a second credit; `input_supplier_cancelled:<orderId>` marker blocks a second dock | source-verified |

## Complete end-to-end trace

**Public tool / action + schema.**
- `get_input_market` (domain `markets`, action `get_input_market`, phase `*`, `readOnly: true`, order 74). No hand-written `inputSchema`; the registry generates a closed migration schema and narrows read-tool keys (`tools/registry.ts#TOOL_REGISTRY`, `fallbackArgKeysFor`). Handler signature `invoke(state, _args, context)`.
- `order_input` (domain `inputs`, action `order_input`, phase `M/A/E`, order 51). Schema from `inputActionSchema('order_input')` → `schemaWithExtraArgs('order_input','inputs', …)` plus the domain-wide migration schema; handler reads `product`/`item`, `quantity`/`qty`, optional `supplier`/`supplier_id`, `deliveryDay`, `supplierStockUnits`, refuge and seed-lot keys (`inputs.ts#inputsToolEntries`).
- `cancel_input_order` (domain `inputs`, action `cancel_input_order`, phase `M/A/E`, order 51.2), same schema family, reads `orderId`/`order_id`/`order`.

**Registration / availability predicate.** `TOOL_REGISTRY` is the immutable superset sorted by fractional order; `TOOL_BY_NAME` throws on duplicates. `providerVisibleTools()` filters only `placeholder !== true && agentSafe !== false` (`isAgentAdmitted`). `availableToolsForState(state, phase)` filters by phase (`toolsForPhase`), optional `tool.available`, and `tool.prerequisite` domains; none of the three standing tools has a state predicate beyond phase `M/A/E` (read tool is `*`). `invokeToolCore` applies the dispatcher guard chain (call-id length, arg size, phase, dry-run, prerequisite domains, bankruptcy, `validateToolArgs` with `normalizeToolArgKeys`) before the handler (`runner/dispatcher.ts#invokeToolCore`, `#invokeTool`).

**Handler.** `order_input.invoke` resolves the catalog product and supplier and calls `placeInputOrder(state, product, supplier, quantity, {… seed: context.seed …})`; `get_input_market.invoke` calls `inputMarketQuote` for every catalog product using `activeSupplyShocks` and `context.seed`; `cancel_input_order.invoke` calls `cancelInputOrder(state, orderId)`.

**Engine mutation.**
- `src/farmbench/engine/input-market.ts#placeInputOrder` computes `supplierScore = getInputSupplierReputationScore(state, supplier.id)`, `supplierStandingFactor = supplierScore/100`, `supplierStandingPriceMultiplier = reputationServiceFeeMultiplier(supplierScore)`; availability is `inputAvailability(orderStock, quantity, supplierStandingFactor)`.
- `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding` checks `inputSupplierSettlementKey(orderId) = "input_supplier_settled:<orderId>"` in `programsState.applications`; if absent it calls `recordInputSupplierStanding` with `delta = costCents >= 50_000 ? 2 : 1`, then appends the marker.
- `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` writes the per-id key `input_supplier:<id>` and mirrors the legacy `COUNTERPARTY.inputSupplier` key so shared readers agree; `getInputSupplierReputationScore` falls back to the legacy key, then to neutral 50, when the per-id key is unseen.
- Cancellation (`input-market.ts#cancelInputOrder`) applies a one-time `-1` dock guarded by `input_supplier_cancelled:<orderId>`.

**Scheduler / Night caller.** The morning delivery is settled by `deliverDueInputOrders` (`input-market.ts#deliverDueInputOrders`), called from `createMarketSystem`'s tick (`market-system.ts#createMarketSystem`, line ~987). It converts the scheduled `input_delivery` into an inventory lot with `valueCents = amountCents` and posts `inventory` debit / `prepaid_expenses` credit. It throws if the lot already exists, so replay cannot double-deliver.

**Persisted state / invariants.** `FarmState.reputation.counterparties` (`state/types.ts`), validated by `assertReputation` (`state/invariants-community.ts`) and reloaded consistently by `state/invariants-standing-reload.ts`. `programsState.applications` holds once-markers; `extendedSystems.inputMarket.reputation` is bounded by `invariants-extra.ts`. `assertSupplyShocks` does not own standing; standing is independent of shock expiry.

**Observation / alert.** The quote returns `supplierStandingPriceMultiplier` and per-product `available`; the order result returns `supplierStandingScore`, `supplierStandingKey`, `supplierStandingDelta`; the cancellation notice is `INPUT_ORDER_CANCELLED`. No caller flag can set a score — `getInputSupplierReputationScore` accepts only `(state, supplierId?)`.

**Ledger / NAV settlement.** Order: `prepaid_expenses`/`cash`. Delivery: `inventory`/`prepaid_expenses`. `computeNav` (`scoring.ts#computeNav` → `navCore`) counts inventory at `valueCents` (holding) with a 0.85 forced haircut; **input-supplier standing has no direct NAV bucket** — it is a priced relationship (quote multiplier + fill authority), which is the documented design (`environmentalQualityBreakdown` prices neighbour and landlord standing only).

**Exact source symbols.** `engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#inputAvailability`, `#deliverDueInputOrders`; `engine/input-supplier-standing.ts#withSupplierSettlementStanding`, `#inputSupplierSettlementKey`; `engine/reputation.ts#getInputSupplierReputationScore`, `#recordInputSupplierStanding`, `#reputationServiceFeeMultiplier`, `#DEFAULT_REPUTATION_SCORE`; `tools/registry/inputs.ts#inputsToolEntries`; `tools/registry/markets.ts#marketsToolEntries` (`get_input_market`); `tools/registry/market-input-quote.ts#inputMarketQuote`.

**Evidence class:** source-verified (catalog defaults referenced as committed-artifact where noted).
