# Stage 6 — Timing decision

Gate: **Fully functional**.

Can the agent observe a pulse and place a sale whose realized close is the
engine quote, not a passed-in number?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot` (`markets-tool-sell-spot.ts:122-945`), phase `E` |
| Handler | prices via `counterpartySalePriceCents` (`markets-tool-sell-spot.ts:266-270`) |
| Engine mutation | `sellSpotLot` consumes the lot and posts the ledger (`markets.ts:851-1048`) |
| Scheduler/Night caller | direct tool action |
| Persisted state | inventory decremented, cash/receivables posted (`markets.ts:963-1010`) |
| Observation/alert | returns `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `revenueCents` |
| Ledger/NAV settlement | `postLedgerEntry` debit cash / credit crop_sales (`markets.ts:965-1003`) |
| Source symbol | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` |
| Evidence | source-verified |

## Trace

The agent reads the pulse via `get_market_prices`, then sells with `sell_spot`.
The settlement price is derived from `state.market.pricesCents` through
`counterpartySalePriceCents` (`market-system.ts:1321-1342`), i.e. the engine
quote after the seasonal factor, not a caller value. Inventory is consumed and
cash is posted.

Note: `sell_spot` is phase `E` only. Whether a sale in the same evening phase
sees the just-stepped close depends on tick/system ordering and was not
re-probed; the agent can always read the last recorded close first.
