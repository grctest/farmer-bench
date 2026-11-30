# Stage 5 — Expiry

Expired shocks stop taxing quotes and orders via active-record filtering, and the supplier standing effect persists on its own record. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `activeShocks` published in quote; `lapsedYearIndex`-style status for shocks |
| Reachable | Pass | annual roll with `lastUpdateYearIndex` guard |
| Executed | Pass | `expireSupplyShocks:96-105` flips status; `activeSupplyShocks` filters |
| Effective | Pass | `supplyShockPriceMultiplier`/`rationingPct` skip non-active records |
| Observable | Pass | `started`/`expired` returned by `advanceSupplyShocks` |
| Settled/durable | Pass | shock records persisted; standing persists independently |
| Repeatable | Pass | no re-tax after expiry; one roll per year |

## Complete trace

- **Public tool / schema:** `get_input_market_quote` read-only; no manual shock tool required.
- **Registration / predicate:** `advanceSupplyShocks` wired via `createSupplyShockSystem` in `market-system.ts:210`.
- **Handler:** `supply-shocks.ts#advanceSupplyShocks:257-304` rolls only when `lastYear !== clock.yearIndex`, expires past records, revalidates pending orders/contracts.
- **Engine mutation:** `expireSupplyShocks:96` sets `status:'expired'`; active filters at `supplyShockPriceMultiplier:116` and `supplyShockRationingPct:137`.
- **Scheduler / Night:** market system tick owns the annual roll; not a caller-advertised tool.
- **Persisted state / invariants:** `state.supplyShocks.records`, `lastUpdateYearIndex`.
- **Observation / alert:** quote `activeShocks`, `started`/`expired` lists.
- **Ledger / NAV:** expired shock produces no further price/quantity effect.
- **Source symbols:** `supply-shocks.ts#expireSupplyShocks:96`, `#advanceSupplyShocks:257`, `#activeRationingShock:147`; `market-system.ts:210`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`. Historical stage analysis above is retained.
