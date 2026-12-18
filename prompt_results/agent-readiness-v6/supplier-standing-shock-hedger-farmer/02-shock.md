# Stage 2 — Shock

**Claim under test:** `rationedSupplyQuantity` caps the delivered amount and `supplyShockPriceMultiplier` prices it from active shock state.

**Verdict: Fully functional.** All seven gates pass in current source.

## Evidence matrix

| Gate | Evidence (current symbol) | Class |
|---|---|---|
| Exposed | `get_supply_shocks` (domain `supply_shocks`, action `get_status`, phase `*`, readOnly, order 118) → `supplyShockReadContext`; `get_input_market` exposes `priceMultiplier`, `rationingPct`, `shockIds`, `available`, `substitutes` | source-verified |
| Reachable | Standard runs wire the shock system; `order_input` is phase `M/A/E` with cash check; neutral supplier fills 90% of a requested lot | source-verified |
| Executed | `placeInputOrder` posts one `prepaid_expenses`/`cash` pair for the rationed `fulfillable`, not the caller quantity | source-verified |
| Effective | `supplyShockPriceMultiplier` and `rationedSupplyQuantity` are called in both quote and order paths from `activeSupplyShocks` | source-verified |
| Observable/recoverable | `SUPPLY_SHOCK_STARTED`/`SUPPLY_SHOCK_EXPIRED` notices, `INPUT_ETA_REVISED` notice with `shockId`, `SUPPLY_SHOCK_ORDER_RATIONED` revalidation notice | source-verified |
| Settled/durable | Shock records persisted in `FarmState.supplyShocks.records` and validated by `assertSupplyShocks`; refunds ledger-posted once per order | source-verified |
| Repeatable/economical | `expireSupplyShocks` + status filter stop expired records affecting quotes; annual roll keyed by `lastUpdateYearIndex` | source-verified |

## Complete end-to-end trace

**Public tool / action + schema.**
- `get_supply_shocks` — `tools/registry/advanced-systems.ts#supplyShocksTool`: order 118, domain `supply_shocks`, action `get_status`, phase `*`, `readOnly: true`, no declared schema (generated read-tool schema). Handler accepts `category`, `productId`.
- `get_input_market` — order 74, phase `*`, readOnly; read filters are echoed in `ignoredArgs` rather than silently applied.
- `order_input` — order 51, phase `M/A/E`, schema `inputActionSchema('order_input')`.

**Registration / availability predicate.** All three are in `TOOL_REGISTRY` via the advanced-systems, markets and inputs groups. `providerVisibleTools()` admits them (no `placeholder`/`agentSafe:false`). `availableToolsForState` keeps them in every applicable phase; `get_supply_shocks` has no domain prerequisite; `order_input` has no state predicate beyond phase and dispatcher guards.

**Handler.**
- `get_supply_shocks.invoke` → `supplyShockReadContext(state.supplyShocks?.records, {yearIndex, day}, category, productId)` (`engine/market-rhythm.ts#supplyShockReadContext`), which projects `active`, `expired`, `rationingPct`, `priceMultiplier`, `severity`, `context: 'input-cost'`, `salePriceEffect: 'none'`.
- `get_input_market.invoke` → `activeSupplyShocks` then `inputMarketQuote` per product.
- `order_input.invoke` → `placeInputOrder` with `seed: context.seed`.

**Engine mutation.**
- `engine/supply-shocks.ts#supplyShockPriceMultiplier(records, category, productId?)` multiplies `priceMultiplier` of every record passing `supplyShockAffectsProduct` and floors at 1 (`Math.max(1, …)`).
- `#supplyShockRationingPct` takes the tightest active cap in `[0,100]`.
- `#rationedSupplyQuantity({desiredQuantity, rationingPct, substitutes?, substituteRecoveryPct?})` returns `availableQuantity = desired × min(1, rationingPct/100 + recovery/100)`, `shortfallQuantity`, `substituteUsed`.
- `#createSupplyShockSystem` builds the tick hook; `#advanceSupplyShocks` expires finished records, rolls annual definitions once per year, revalidates pending orders/contracts, and appends once-keyed notices.
- `placeInputOrder` computes `fulfillable = floor(rationed.availableQuantity)`, then prices from `supplyShockPriceMultiplier`, macro coupling and the standing multiplier, and posts the ledger at the **bounded** quantity.

**Scheduler / Night caller.** `createSupplyShockSystem` is created in `engine/systems.ts#catalogSystemOptions` (`shocksEnabled = true`) and pushed into `createStandardSystems` (order after `markets`, before `finance`); `standardSystemNames` includes `supplyShocks` when the option is present. `runner/dispatcher.ts#createSession` passes `catalogSystemOptions(sessionRun.catalog, 'realism_v1', sessionRun.state.runConfig)` and builds `createStandardSystems(systemOptions)`, so provider-driven runs tick shocks. `advanceSupplyShocks` uses `state.runConfig?.shockFrequencyMultiplier ?? 1`; `standard` resolves to `FALLBACK_SHOCK_MULTIPLIER.standard = 1` (`engine/run-config.ts`), so catalog annual probabilities (committed-artifact: `catalog/data/supply-shocks/shocks.json`, e.g. fertilizer 0.08, fuel 0.05) are live — no opt-in required.

**Persisted state / invariants.** `FarmState.supplyShocks.records`, `lastUpdateYearIndex`, `lastUpdateDay`; `assertSupplyShocks`/`assertSupplyShockRecord` enforce unique ids, valid dates, `status ∈ SHOCK_STATUSES`, and reject an `active` record whose expiry has passed state clock. Records survive save/load via the state seam.

**Observation / alert.** `SUPPLY_SHOCK_STARTED`/`SUPPLY_SHOCK_EXPIRED` (keyed by record id), `SUPPLY_SHOCK_ORDER_RATIONED` / `FUEL_RATIONED`, and `INPUT_ETA_REVISED` naming the `shockId` from `activeRationingShock`.

**Ledger / NAV settlement.** When a shock starts, `revalidateSupplyShockExposure` refunds the rationed-away prepaid amount via a balanced `cash` debit / `prepaid_expenses` credit and resyncs `finance.cashCents` from `accountBalanceCents(ledger,'cash')`; delivered inventory and NAV follow `deliverDueInputOrders`. `computeNav` reads the same ledger/inventory state; no separate shock NAV counter exists.

**Exact source symbols.** `engine/supply-shocks.ts#createSupplyShockSystem`, `#advanceSupplyShocks`, `#activeSupplyShocks`, `#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#rationedSupplyQuantity`, `#supplyShockAffectsProduct`, `#activeRationingShock`, `#expireSupplyShocks`, `#supplyShockExpired`, `#revalidateSupplyShockExposure`, `#appendShockNotices`; `engine/market-rhythm.ts#supplyShockReadContext`; `engine/systems.ts#catalogSystemOptions`; `engine/run-config.ts#FALLBACK_SHOCK_MULTIPLIER`, `#shockFrequencyMultiplierFor`; `tools/registry/advanced-systems.ts#supplyShocksTool`; `tools/registry/market-input-quote.ts#inputMarketQuote`.

**Evidence class:** source-verified (catalog probabilities are committed-artifact; no runtime re-probe).
