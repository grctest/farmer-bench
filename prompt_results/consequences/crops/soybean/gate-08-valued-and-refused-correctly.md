# Gate 8 — Valued and refused correctly (`soybean`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `sell_grain`, IP/food-grade, contract, donation, crush/feed |
| Registration / availability | Market tools (`tools/registry/markets.ts`) |
| Handler | `sellSpotLot` via `spotQuoteForLot` |
| Engine mutation | Inventory removal; cash/receivable |
| Scheduler/Night caller | Night limit fills |
| Persisted state / invariants | Lot grade/moisture/DON/germination consumed |
| Observation / alert | Pre-sale risk readout |
| Recovery action | Dry/isolate/dispose |
| Buyer / disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:474`) → ticket (`elevator.ts:916`) |
| Ledger / NAV settlement | `postLedgerEntry` |
| Source symbol | `timing-curves.ts#ipBackedContractFactor` (`:1125-1138`) |
| Evidence class | source-verified |

## Assessment

Persisted quality truth overrides caller grade labels before the ticket is built
(`market-sale-paths.ts:477-558`). IP-backed soybean programmes without a signed contract take the
published 0.8× fallback (`timing-curves.ts:1114-1138`) rather than a full premium. Every outlet was
not individually re-verified.
