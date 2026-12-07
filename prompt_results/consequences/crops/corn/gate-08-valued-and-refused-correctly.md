# Gate 8 — Valued and refused correctly (`corn`)

Gate verdict: **Pass (settlement chain) / Partial (outlet breadth)**

| Trace | Value |
|---|---|
| Public tool/action and schema | `sell_grain`, spot/contract/donation/feed, storage moves |
| Registration / availability | Market tools under `tools/registry/markets.ts` |
| Handler | `sellSpotLot` consults `spotQuoteForLot` |
| Engine mutation | Inventory removal and cash/receivable posting |
| Scheduler/Night caller | Limit-order fills at Night |
| Persisted state / invariants | Lot grade/moisture/mycotoxin consumed, not caller labels |
| Observation / alert | Pre-sale risk readout (`drying.ts:1422-1434`) |
| Recovery action | Dry / isolate / dispose |
| Buyer / disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:474`) → `buildSettlementTicket` (`elevator.ts:916`) |
| Ledger / NAV settlement | `postLedgerEntry`; inventory decrement |
| Source symbol | `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#settlementTicketForLot` |
| Evidence class | source-verified |

## Assessment

Persisted DON, germination, bruise, moisture and refusal truth override the caller grade before the
ticket is built (`market-sale-paths.ts:477-558`), and the ticket prints every deduction
(`elevator.ts:916-1015`). I did not individually re-verify every outlet (donation, feed, contract)
consumes the same ticket; that breadth is marked partial.
