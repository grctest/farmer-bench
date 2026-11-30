# Stage 4 — Substitution

`rationedSupplyQuantity` applies a provisional substitute-recovery share from active shock state, and substitute use is disclosed; the quote's availability base still omits standing/stock (SUP-01). Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | quote publishes `substitutes`, `substituteUsed` via `rationedSupplyQuantity` |
| Reachable | Pass | active shocks carry `substitutes` lists |
| Executed | Pass | `inputMarketQuote:83` and `placeInputOrder:673` pass `substitutes` |
| Effective | Pass | recovery pct restores a capped shortfall; no extra inventory minted |
| Observable | Pass | `substitutes` and `activeRationingShock` in quote/notices |
| Settled/durable | Pass | delivered quantity bounded by state-derived cap |
| Repeatable | Pass | recovery only applies while a shock with substitutes is active |

## Complete trace

- **Public tool / schema:** `get_input_market_quote` with `substitutes`, `available`, `rationingPct`; `order_input` with `productId`, `quantity`.
- **Registration / predicate:** `marketsToolEntries` → `TOOL_REGISTRY`.
- **Handler:** `market-input-quote.ts#inputMarketQuote:78-88`; `supplyShockSubstitutes:165-177`.
- **Engine mutation:** `supply-shocks.ts#rationedSupplyQuantity:180-213` — `available = desired × min(1, rationing/100 + recovery/100)`, `substituteUsed` true only when substitutes exist and recovery > 0.
- **Scheduler / Night:** shock states advance via `advanceSupplyShocks` (market-system.ts:210).
- **Persisted state / invariants:** `supplyShocks.records[].substitutes`; order inventory ledger.
- **Observation / alert:** `activeRationingShock` names real shortfalls only (cap < 100).
- **Ledger / NAV:** substitution never mints extra inventory; payout/expense bounded by cap.
- **Source symbols:** `supply-shocks.ts#supplyShockSubstitutes:165`, `#rationedSupplyQuantity:180`; `market-input-quote.ts:83`; `input-market.ts:673`.
- **Evidence class:** source-verified.

## Finding cross-reference

- **SUP-01 (Medium)** applies here too: the quote's `desiredQuantity` is `supplierOrderFill({quantity: capUnits})` with no standing/stock factor, so `available` can overstate orderable units. See [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: SUP-01 open — quote fill omits `stockUnits`/`availabilityPct`. Current symbols: `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`. Historical stage analysis above is retained.
