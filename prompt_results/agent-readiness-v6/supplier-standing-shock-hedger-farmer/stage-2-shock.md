# Stage 2 — Shock

`rationedSupplyQuantity` caps delivered amount and `supplyShockPriceMultiplier` prices it from active shock state; both have live quote and order callers. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_input_market_quote` publishes `rationingPct`, `priceMultiplier`, `substitutes` |
| Reachable | Pass | seeded annual shocks become active via `createSupplyShockSystem` |
| Executed | Pass | `inputMarketQuote:65-87` and `placeInputOrder:673-690` call both helpers |
| Effective | Pass | delivered quantity and unit price change with active shock state |
| Observable | Pass | `activeShocks` included in quote result; `activeRationingShock` notices |
| Settled/durable | Pass | order expense and inventory settle once with rationed quantity |
| Repeatable | Pass | cards keyed by seed/year; `expireSupplyShocks` flips status |

## Complete trace

- **Public tool / schema:** `get_input_market_quote` (registry/markets.ts:1505-1546) returns per-product `available`, `unitPriceCents`, `priceMultiplier`, `rationingPct`, `substitutes`, `activeShocks`.
- **Registration / predicate:** `marketsToolEntries` in `TOOL_REGISTRY`; `availableToolsForState`; `invokeTool`.
- **Handler:** `registry/market-input-quote.ts#inputMarketQuote:54-144` uses `supplyShockPriceMultiplier:65`, `supplyShockRationingPct:78`, `supplyShockSubstitutes:79`, `rationedSupplyQuantity:83`.
- **Engine mutation:** `placeInputOrder` (input-market.ts:673-690) applies the same helpers to the actually delivered quantity/price.
- **Scheduler / Night:** `createSupplyShockSystem` / `advanceSupplyShocks` (supply-shocks.ts:257) run in `market-system.ts:210` and roll/expire annually.
- **Persisted state / invariants:** `state.supplyShocks.records` with status `active|expired`.
- **Observation / alert:** quote and web `activeShocks`.
- **Ledger / NAV:** order posts one expense; caller quantity/price cannot inflate.
- **Source symbols:** `supply-shocks.ts#supplyShockPriceMultiplier:109`, `#rationedSupplyQuantity:180`, `#advanceSupplyShocks:257`; `market-input-quote.ts#inputMarketQuote:54`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`. Historical stage analysis above is retained.
