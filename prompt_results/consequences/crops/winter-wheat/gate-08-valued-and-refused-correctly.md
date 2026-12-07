# Gate 8 — Valued and refused correctly (`winter_wheat`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `sell_grain`, contract, donation/feed, straw sale |
| Registration / availability | Market tools; straw as `straw-bedding` inventory |
| Handler | `sellSpotLot` via `spotQuoteForLot` |
| Engine mutation | Inventory removal; cash/receivable |
| Scheduler/Night caller | Night limit fills |
| Persisted state / invariants | Lot grade/moisture/DON consumed |
| Observation / alert | Pre-sale risk readout |
| Recovery action | Dry/isolate/dispose |
| Buyer / disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:474`) → ticket (`elevator.ts:916`) |
| Ledger / NAV settlement | `postLedgerEntry` |
| Source symbol | `timing-curves.ts#contractSettlementMode` (`:1102-1108`) |
| Evidence class | source-verified |

## Assessment

Grain and straw are separate inventory items with their own value, so a byproduct is not double-counted against grain. Winter wheat is contract-discounted and takes the 0.8× spot fallback without a signed buyer (`timing-curves.ts:1041-1111`). Every outlet was not individually traced.
