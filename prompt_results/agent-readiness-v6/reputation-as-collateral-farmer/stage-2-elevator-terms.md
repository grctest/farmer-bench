# Stage 2 - Elevator terms

Better standing must really change price or terms at the elevator outlet.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `sell_spot` and limit-order paths are registered; `get_market_standing` exposes the buyer view. | source-verified |
| Reachable | Pass | A sale lot plus an elevator counterparty is enough; no caller standing argument exists. | source-verified |
| Executed | Pass | Sale settlement calls `recordBuyerSale(next, 'elevator', sold.revenueCents)` at `src/farmbench/engine/market-system.ts:1689`. | source-verified |
| Effective | Pass | `counterpartySalePriceCents` applies `getBuyerStanding(...).priceMultiplier` to the state-derived market price at `src/farmbench/engine/market-system.ts:1321-1342`. | source-verified |
| Observable/recoverable | Pass | `getBuyerStanding` returns band, multipliers and blacklist at `src/farmbench/engine/buyer-standing.ts:100-145`; observation publishes elevator standing at `src/farmbench/engine/observe-views.ts:785`. | source-verified |
| Settled/durable | Pass | Reputation write is persisted with the sale state; no separate NAV bucket exists. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `sell_spot` in `src/farmbench/tools/registry/markets-tool-sell-spot.ts`; `get_market_standing` in the markets/observability surface.
- Registration/availability: spot sale path is phase-gated by the markets tool; the standing read is provider-visible.
- Handler: `sell_spot` checks `buyerStandingBlock(state, 'elevator')` at `markets-tool-sell-spot.ts:201`, quotes with `counterpartySalePriceCents` at `:266`, and records the sale at `:745`.
- Engine mutation: `recordSaleReputation` via `recordBuyerSale` (`src/farmbench/engine/buyer-standing.ts:158-164`).
- Scheduler/Night caller: Night limit fills apply the same block and call `recordBuyerSale` at `src/farmbench/engine/market-system.ts:1436` and `:1689`.
- Persisted state/invariants: `marketSalePaths.counterpartyStanding` plus `state.reputation.counterparties`.
- Observation/alert: `getBuyerStanding`; elevator staff id is folded into the elevator key at `src/farmbench/engine/buyer-standing.ts:32-36`.
- Ledger/NAV: sale revenue posts through `sellSpotLot`; standing is not separately valued.
- Source symbol: `src/farmbench/engine/market-system.ts#counterpartySalePriceCents`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Runtime not re-probed.
