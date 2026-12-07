# Gate 8 — Valued and refused correctly (`corn_early`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `sell_grain`, contracts, donation/feed |
| Registration / availability | Market tools (`tools/registry/markets.ts`) |
| Handler | `sellSpotLot` via `spotQuoteForLot` |
| Engine mutation | Inventory removal; cash/receivable |
| Scheduler/Night caller | Night limit fills |
| Persisted state / invariants | Lot grade/moisture consumed |
| Observation / alert | Pre-sale risk readout |
| Recovery action | Dry/isolate/dispose |
| Buyer / disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:474`) → ticket (`elevator.ts:916`) |
| Ledger / NAV settlement | `postLedgerEntry` |
| Source symbol | `elevator.ts:482` (lot `corn_early` priced as `corn`) |
| Evidence class | source-verified |

## Assessment

The hybrid's lots are priced on the inherited corn profile at settlement
(`elevator.ts:482`, `drying.ts:108-110`) while keeping `productId: corn_early` on the lot. The 195
bu/ac ceiling is a stand property and is not overridden by the alias. I did not verify every outlet
individually.
